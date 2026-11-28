import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderApp, mountApp } from './render';
import { cartService } from '../../services/cartService';
import { orderService } from '../../services/orderService';
import { stockOf, readProducts } from '../helpers';

const addToCart = (productId, qty = 1) => (user) => cartService.addItem(user.id, productId, qty);

describe('Carrinho (tela)', () => {
  it('adiciona pelo detalhe do produto e atualiza o contador do cabeçalho', async () => {
    const { ui } = await renderApp('/produtos/p-002', { as: 'customer' });
    await ui.click((await screen.findAllByRole('button', { name: /Adicionar ao carrinho/ }))[0]);
    expect(await screen.findByText('Nexus Phone Lite 64 GB adicionado ao carrinho.')).toBeInTheDocument();
    await ui.click(await screen.findByRole('link', { name: 'Carrinho, 1 itens' }));
    expect(await screen.findByRole('heading', { name: 'Carrinho' })).toBeInTheDocument();
    expect(screen.getAllByText(/1\.299,00/).length).toBeGreaterThan(0);
  });

  it('altera a quantidade e recalcula os valores automaticamente', async () => {
    const { ui } = await renderApp('/carrinho', { as: 'customer', setup: addToCart('p-002') });
    await screen.findByText('Nexus Phone Lite 64 GB');
    await ui.click(screen.getByRole('button', { name: 'Aumentar quantidade' }));
    expect((await screen.findAllByText(/2\.598,00/)).length).toBeGreaterThan(0);
    await ui.click(screen.getByRole('button', { name: 'Diminuir quantidade' }));
    await waitFor(() => expect(screen.queryAllByText(/2\.598,00/)).toHaveLength(0));
    expect(screen.getAllByText(/1\.299,00/).length).toBeGreaterThan(0);
  });

  it('impede quantidade acima do estoque', async () => {
    await renderApp('/carrinho', { as: 'customer', setup: addToCart('p-016', 3) }); // estoque 3
    await screen.findByText('Caixa de Som Portátil Nexus Boom');
    expect(screen.getByRole('button', { name: 'Aumentar quantidade' })).toBeDisabled();
  });

  it('remove um produto e mostra o carrinho vazio', async () => {
    const { ui } = await renderApp('/carrinho', { as: 'customer', setup: addToCart('p-002') });
    await ui.click(await screen.findByRole('button', { name: 'Remover Nexus Phone Lite 64 GB' }));
    expect(await screen.findByText('Seu carrinho está vazio')).toBeInTheDocument();
  });

  it('rejeita cupom inexistente', async () => {
    const { ui } = await renderApp('/carrinho', { as: 'customer', setup: addToCart('p-002') });
    await ui.type(await screen.findByLabelText('Cupom de desconto'), 'FALSO');
    await ui.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(await screen.findByText('Cupom inexistente ou inválido.')).toBeInTheDocument();
  });

  it('aplica cupom válido, mostra o desconto e permite removê-lo', async () => {
    const { ui } = await renderApp('/carrinho', { as: 'customer', setup: addToCart('p-002') });
    await ui.type(await screen.findByLabelText('Cupom de desconto'), 'nexus10');
    await ui.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(await screen.findByText(/10% de desconto em toda a compra/)).toBeInTheDocument();
    expect(screen.getAllByText(/1\.169,10/).length).toBeGreaterThan(0); // 1.299,00 - 129,90
    await ui.click(screen.getByRole('button', { name: 'Remover cupom' }));
    await waitFor(() => expect(screen.queryByText(/10% de desconto em toda a compra/)).toBeNull());
  });

  it('cupom com valor mínimo é recusado em compra pequena', async () => {
    const { ui } = await renderApp('/carrinho', { as: 'customer', setup: addToCart('p-011') });
    await ui.type(await screen.findByLabelText('Cupom de desconto'), 'TECH15');
    await ui.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(await screen.findByText(/a partir de/)).toBeInTheDocument();
  });

  it('bloqueia a finalização quando o estoque mudou depois de adicionar', async () => {
    await renderApp('/carrinho', {
      as: 'customer',
      setup: async (user) => {
        await cartService.addItem(user.id, 'p-016', 3);
        localStorage.setItem('nexus:products', JSON.stringify(readProducts().map((p) => (p.id === 'p-016' ? { ...p, stock: 1 } : p))));
      },
    });
    expect(await screen.findByText(/estoque indisponível ou insuficiente/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Finalizar compra' })).toBeDisabled();
  });

  it('"Finalizar compra" leva ao checkout', async () => {
    const { ui } = await renderApp('/carrinho', { as: 'customer', setup: addToCart('p-002') });
    await ui.click(await screen.findByRole('button', { name: 'Finalizar compra' }));
    expect(await screen.findByRole('heading', { name: 'Finalizar compra' })).toBeInTheDocument();
  });
});

describe('Checkout e confirmação (tela)', () => {
  const fillCard = async (ui, number = '4111111111111111') => {
    await ui.type(screen.getByLabelText('Número do cartão'), number);
    await ui.type(screen.getByLabelText('Nome impresso no cartão'), 'Marina Albuquerque');
    await ui.type(screen.getByLabelText('Validade'), '1240');
    await ui.type(screen.getByLabelText('CVV'), '123');
  };

  it('carrinho vazio não permite finalizar', async () => {
    await renderApp('/checkout', { as: 'customer' });
    expect(await screen.findByText('Não há itens para finalizar')).toBeInTheDocument();
  });

  it('preenche o endereço salvo do cliente', async () => {
    await renderApp('/checkout', { as: 'customer', setup: addToCart('p-002') });
    expect(await screen.findByLabelText('Rua')).toHaveValue('Av. João Naves de Ávila');
    expect(screen.getByLabelText('Cidade')).toHaveValue('Uberlândia');
  });

  it('exige forma de pagamento', async () => {
    const { ui } = await renderApp('/checkout', { as: 'customer', setup: addToCart('p-002') });
    await ui.click(await screen.findByRole('button', { name: 'Confirmar pedido' }));
    expect(await screen.findByText('Selecione uma forma de pagamento.')).toBeInTheDocument();
  });

  it('valida os dados do cartão', async () => {
    const { ui } = await renderApp('/checkout', { as: 'customer', setup: addToCart('p-002') });
    await ui.click(await screen.findByLabelText('Cartão de crédito'));
    await ui.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(await screen.findByText('Número de cartão inválido.')).toBeInTheDocument();
    expect(screen.getByText('Validade inválida (MM/AA).')).toBeInTheDocument();
    expect(screen.getByText('CVV inválido.')).toBeInTheDocument();
  });

  it('valida o endereço', async () => {
    const { ui } = await renderApp('/checkout', { as: 'customer', setup: addToCart('p-002') });
    await ui.clear(await screen.findByLabelText('Rua'));
    await ui.click(screen.getByLabelText('PIX'));
    await ui.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(await screen.findByText('Informe a rua.')).toBeInTheDocument();
  });

  it('finaliza com cartão: registra o pedido, baixa estoque e mostra a confirmação', async () => {
    const { ui } = await renderApp('/checkout', { as: 'customer', setup: addToCart('p-002', 2) });
    const before = stockOf('p-002');
    await ui.click(await screen.findByLabelText('Cartão de crédito'));
    await fillCard(ui);
    await ui.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    expect(await screen.findByRole('heading', { name: 'Compra realizada com sucesso!' })).toBeInTheDocument();
    expect(screen.getAllByText('NX-10001').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Pagamento aprovado').length).toBeGreaterThan(0);
    expect(screen.getByText('Cartão de crédito')).toBeInTheDocument();
    expect(stockOf('p-002')).toBe(before - 2);

    await ui.click(screen.getByRole('link', { name: 'Ver meus pedidos' }));
    expect(await screen.findByRole('heading', { name: 'Meus pedidos' })).toBeInTheDocument();
    expect(await screen.findByText('NX-10001')).toBeInTheDocument();
  });

  it('finaliza com PIX: pedido fica aguardando pagamento', async () => {
    const { ui } = await renderApp('/checkout', { as: 'customer', setup: addToCart('p-011') });
    await ui.click(await screen.findByLabelText('PIX'));
    await ui.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(await screen.findByRole('heading', { name: 'Compra realizada com sucesso!' })).toBeInTheDocument();
    expect(screen.getAllByText('Aguardando pagamento').length).toBeGreaterThan(0);
  });

  it('não registra o pedido se o estoque acabou antes da confirmação', async () => {
    const { ui, user } = await renderApp('/checkout', { as: 'customer', setup: addToCart('p-016', 3) });
    await ui.click(await screen.findByLabelText('PIX'));
    localStorage.setItem('nexus:products', JSON.stringify(readProducts().map((p) => (p.id === 'p-016' ? { ...p, stock: 1 } : p))));
    const before = (await orderService.listByUser(user.id)).length;
    await ui.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect((await screen.findAllByText(/estoque insuficiente/i)).length).toBeGreaterThan(0);
    expect((await orderService.listByUser(user.id)).length).toBe(before);
    expect(stockOf('p-016')).toBe(1);
  });

  it('a confirmação continua disponível após recarregar (pedido persistido)', async () => {
    const { ui, unmount } = await renderApp('/checkout', { as: 'customer', setup: addToCart('p-011') });
    await ui.click(await screen.findByLabelText('PIX'));
    await ui.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    await screen.findByRole('heading', { name: 'Compra realizada com sucesso!' });
    unmount();
    // "atualizar a página": nova montagem na mesma URL, mantendo o localStorage
    mountApp('/pedidos/NX-10001/confirmacao');
    expect(await screen.findByRole('heading', { name: 'Compra realizada com sucesso!' })).toBeInTheDocument();
  });
});

describe('Meus pedidos (tela)', () => {
  it('lista apenas os pedidos do cliente autenticado, com status e valor', async () => {
    await renderApp('/pedidos', { as: 'customer' });
    expect(await screen.findByText('NX-9001')).toBeInTheDocument();
    expect(screen.queryByText('NX-9002')).toBeNull(); // pedido de outro cliente
    expect(screen.getAllByRole('link', { name: 'Ver detalhes' })).toHaveLength(4);
    expect(screen.getAllByText('Entregue').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Cancelado').length).toBeGreaterThan(0);
  });

  it('abre os detalhes de um pedido', async () => {
    const { ui } = await renderApp('/pedidos', { as: 'customer' });
    await ui.click((await screen.findAllByRole('link', { name: 'Ver detalhes' }))[0]);
    expect(await screen.findByRole('heading', { name: 'Produtos' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Entrega/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Pagamento/ })).toBeInTheDocument();
  });

  it('cliente novo vê mensagem de lista vazia', async () => {
    await renderApp('/pedidos', { as: 'new' });
    expect(await screen.findByText('Você ainda não fez pedidos')).toBeInTheDocument();
  });
});
