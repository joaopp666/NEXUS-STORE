import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { renderApp } from './render';
import { productService } from '../../services/productService';
import { orderService } from '../../services/orderService';
import { stockOf } from '../helpers';

const admin = (path) => renderApp(path, { as: 'admin' });

describe('Painel administrativo — dashboard e navegação', () => {
  it('mostra os indicadores, gráficos e pedidos recentes', async () => {
    await admin('/admin');
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    ['Produtos cadastrados', 'Clientes', 'Total de pedidos', 'Faturamento'].forEach((t) => expect(screen.getByText(t, { selector: '.kpi span' })).toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Vendas nos últimos 30 dias' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Produtos mais vendidos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'NX-9012' })).toBeInTheDocument();
  });

  it('usa layout próprio (sem cabeçalho da loja) e navega entre as seções', async () => {
    const { ui } = await admin('/admin');
    await screen.findByRole('heading', { name: 'Dashboard' });
    expect(screen.queryByLabelText('Buscar produtos')).toBeNull();
    const nav = screen.getByRole('navigation', { name: 'Administração' });
    await ui.click(within(nav).getByRole('link', { name: 'Pedidos' }));
    expect(await screen.findByRole('heading', { name: 'Pedidos' })).toBeInTheDocument();
    await ui.click(within(nav).getByRole('link', { name: 'Clientes' }));
    expect(await screen.findByRole('heading', { name: 'Clientes' })).toBeInTheDocument();
  });

  it('sair do painel volta ao login', async () => {
    const { ui } = await admin('/admin');
    await ui.click(await screen.findByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });
});

describe('Painel administrativo — produtos (CRUD)', () => {
  it('lista e filtra produtos', async () => {
    const { ui } = await admin('/admin/produtos');
    await screen.findByText('Nexus Phone X1 128 GB');
    await ui.type(screen.getByLabelText('Buscar produtos'), 'monitor');
    await waitFor(() => expect(screen.queryByText('Nexus Phone X1 128 GB')).toBeNull());
    expect(screen.getByText('Monitor Nexus 24" Full HD')).toBeInTheDocument();
  });

  it('cadastra um produto', async () => {
    const { ui } = await admin('/admin/produtos/novo');
    await ui.type(await screen.findByLabelText('Nome'), 'Headset Teste QA');
    await ui.type(screen.getByLabelText('Descrição resumida'), 'Curto');
    await ui.type(screen.getByLabelText('Descrição completa'), 'Texto longo do produto');
    await ui.selectOptions(screen.getByLabelText('Categoria'), 'audio');
    await ui.type(screen.getByLabelText('Preço (R$)'), '199.9');
    await ui.type(screen.getByLabelText('Quantidade em estoque'), '7');
    await ui.click(screen.getByRole('button', { name: 'Cadastrar produto' }));
    expect(await screen.findByText('Produto cadastrado.')).toBeInTheDocument();
    expect(await screen.findByText('Headset Teste QA')).toBeInTheDocument();
    expect((await productService.list()).some((p) => p.name === 'Headset Teste QA' && p.stock === 7 && p.price === 199.9)).toBe(true);
  });

  it('valida o formulário de produto', async () => {
    const { ui } = await admin('/admin/produtos/novo');
    await ui.click(await screen.findByRole('button', { name: 'Cadastrar produto' }));
    expect(await screen.findByText('Informe o nome.')).toBeInTheDocument();
    expect(screen.getByText('Selecione a categoria.')).toBeInTheDocument();
    expect(screen.getByText('Informe um preço maior que zero.')).toBeInTheDocument();
    await ui.type(screen.getByLabelText('Preço (R$)'), '100');
    await ui.type(screen.getByLabelText('Preço anterior (opcional)'), '90');
    await ui.click(screen.getByRole('button', { name: 'Cadastrar produto' }));
    expect(await screen.findByText('O preço anterior deve ser maior que o preço atual.')).toBeInTheDocument();
  });

  it('edita estoque e preço de um produto', async () => {
    const { ui } = await admin('/admin/produtos/p-011/editar');
    await waitFor(() => expect(screen.getByLabelText('Nome')).toHaveValue('Cabo USB-C Trançado 2 m'));
    await ui.clear(screen.getByLabelText('Quantidade em estoque'));
    await ui.type(screen.getByLabelText('Quantidade em estoque'), '0');
    await ui.clear(screen.getByLabelText('Preço (R$)'));
    await ui.type(screen.getByLabelText('Preço (R$)'), '64.9');
    await ui.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('Produto atualizado.')).toBeInTheDocument();
    await waitFor(() => expect(stockOf('p-011')).toBe(0));
    expect((await productService.getById('p-011')).price).toBe(64.9);
  });

  it('exclui um produto somente após confirmar e preserva os pedidos antigos', async () => {
    const { ui, user } = await admin('/admin/produtos');
    await ui.click(await screen.findByRole('button', { name: 'Excluir Cabo USB-C Trançado 2 m' }));

    let dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText('Excluir produto?')).toBeInTheDocument();
    await ui.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByText('Cabo USB-C Trançado 2 m')).toBeInTheDocument(); // continua na lista

    await ui.click(screen.getByRole('button', { name: 'Excluir Cabo USB-C Trançado 2 m' }));
    dialog = screen.getByRole('alertdialog');
    await ui.click(within(dialog).getByRole('button', { name: 'Excluir' }));
    await waitFor(() => expect(screen.queryByText('Cabo USB-C Trançado 2 m')).toBeNull());
    expect(await productService.getById('p-011')).toBeNull();

    const old = await orderService.getById('NX-9003', user); // pedido que continha o produto excluído
    expect(old.items.some((i) => i.name === 'Cabo USB-C Trançado 2 m')).toBe(true);
  });
});

describe('Painel administrativo — pedidos', () => {
  it('lista, filtra por status e busca por cliente', async () => {
    const { ui } = await admin('/admin/pedidos');
    await screen.findByText('NX-9001');
    await ui.selectOptions(screen.getByLabelText('Filtrar por status'), 'cancelled');
    await waitFor(() => expect(screen.queryByText('NX-9001')).toBeNull());
    expect(screen.getByText('NX-9010')).toBeInTheDocument();
    await ui.selectOptions(screen.getByLabelText('Filtrar por status'), '');
    await ui.type(screen.getByLabelText('Buscar pedidos'), 'Beatriz');
    await waitFor(() => expect(screen.queryByText('NX-9001')).toBeNull());
    expect(screen.getByText('NX-9012')).toBeInTheDocument();
  });

  it('mostra detalhes: produtos, entrega, pagamento e cliente', async () => {
    await admin('/admin/pedidos/NX-9003');
    expect(await screen.findByRole('heading', { name: 'Pedido NX-9003' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Produtos' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Entrega/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Pagamento/ })).toBeInTheDocument();
    expect(screen.getByText('Beatriz Nogueira')).toBeInTheDocument();
  });

  it('só oferece as transições válidas e atualiza o status', async () => {
    const { ui } = await admin('/admin/pedidos/NX-9012'); // aguardando pagamento
    await ui.click(await screen.findByRole('button', { name: 'Marcar como pagamento aprovado' }));
    expect(await screen.findByText('Status atualizado para "Pagamento aprovado".')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /entregue/i })).toBeNull();
    expect(await screen.findByRole('button', { name: 'Marcar como em preparação' })).toBeInTheDocument();
  });

  it('não oferece "entregue" para pedido aguardando pagamento', async () => {
    await admin('/admin/pedidos/NX-9012');
    await screen.findByRole('heading', { name: 'Pedido NX-9012' });
    expect(screen.queryByRole('button', { name: /entregue/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /enviado/i })).toBeNull();
  });

  it('pedido entregue é final: sem ações', async () => {
    await admin('/admin/pedidos/NX-9001');
    expect(await screen.findByText(/status final/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Marcar como|Cancelar pedido/ })).toBeNull();
  });

  it('cancelar exige confirmação', async () => {
    const { ui } = await admin('/admin/pedidos/NX-9009'); // em preparação
    await ui.click(await screen.findByRole('button', { name: 'Cancelar pedido' }));
    const dialog = screen.getByRole('alertdialog');
    await ui.click(within(dialog).getByRole('button', { name: 'Cancelar' })); // desiste
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.queryByText(/status final/)).toBeNull();

    await ui.click(screen.getByRole('button', { name: 'Cancelar pedido' }));
    await ui.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancelar pedido' }));
    expect(await screen.findByText('Status atualizado para "Cancelado".')).toBeInTheDocument();
    expect(await screen.findByText(/status final/)).toBeInTheDocument();
  });

  it('pedido inexistente mostra erro', async () => {
    await admin('/admin/pedidos/NX-0');
    expect(await screen.findByText('Pedido não encontrado.')).toBeInTheDocument();
  });
});

describe('Painel administrativo — clientes', () => {
  it('lista, pesquisa e abre o histórico de compras', async () => {
    const { ui } = await admin('/admin/clientes');
    await screen.findByText('Carlos Eduardo Ramos');
    await ui.type(screen.getByLabelText('Buscar clientes'), 'bia');
    await waitFor(() => expect(screen.queryByText('Carlos Eduardo Ramos')).toBeNull());
    await ui.click(screen.getByRole('link', { name: 'Ver histórico' }));
    expect(await screen.findByRole('heading', { name: 'Beatriz Nogueira' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Histórico de compras' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'NX-9012' })).toBeInTheDocument();
  });

  it('não oferece alteração de senha de clientes', async () => {
    await admin('/admin/clientes/u-0001');
    expect(await screen.findByText(/não podem alterar a senha/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/senha/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /senha/i })).toBeNull();
  });

  it('cliente inexistente mostra mensagem', async () => {
    await admin('/admin/clientes/u-999');
    expect(await screen.findByText('Cliente não encontrado')).toBeInTheDocument();
  });
});
