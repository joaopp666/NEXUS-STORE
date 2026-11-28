import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderApp } from './render';

const link = (name) => screen.queryByRole('link', { name });
const firstCardName = () => document.querySelector('.product-card h3')?.textContent;
const ready = () => screen.findByRole('link', { name: 'Nexus Phone X1 128 GB' });

describe('Catálogo (tela)', () => {
  it('exibe os produtos em cards', async () => {
    await renderApp('/produtos');
    await ready();
    expect(document.querySelectorAll('.product-card').length).toBeGreaterThanOrEqual(15);
  });

  it('pesquisa por nome pelo campo do catálogo', async () => {
    const { ui } = await renderApp('/produtos');
    await ready();
    await ui.type(screen.getByLabelText('Buscar'), 'teclado');
    await waitFor(() => expect(link('Nexus Phone X1 128 GB')).toBeNull());
    expect(link('Teclado Mecânico Nexus K87')).toBeInTheDocument();
  });

  it('pesquisa pela barra do cabeçalho', async () => {
    const { ui } = await renderApp('/');
    await screen.findByRole('heading', { name: /Equipamentos para trabalhar/ });
    await ui.type(screen.getByLabelText('Buscar produtos'), 'monitor{Enter}');
    expect(await screen.findByRole('link', { name: 'Monitor Nexus 27" QHD 165 Hz' })).toBeInTheDocument();
    expect(link('Nexus Phone X1 128 GB')).toBeNull();
  });

  it('filtra por categoria', async () => {
    const { ui } = await renderApp('/produtos');
    await ready();
    await ui.click(screen.getByRole('button', { name: 'Áudio' }));
    await waitFor(() => expect(link('Nexus Phone X1 128 GB')).toBeNull());
    expect(link('Fone Bluetooth Nexus Pulse ANC')).toBeInTheDocument();
  });

  it('filtra por faixa de preço', async () => {
    const { ui } = await renderApp('/produtos');
    await ready();
    await ui.type(screen.getByLabelText('Preço mínimo'), '1000');
    await waitFor(() => expect(link('Cabo USB-C Trançado 2 m')).toBeNull());
    expect(link('Nexus Phone X1 128 GB')).toBeInTheDocument();
  });

  it('combina filtros (categoria + preço máximo)', async () => {
    await renderApp('/produtos?categoria=audio&max=300');
    expect(await screen.findByRole('link', { name: 'Fone de Ouvido In-Ear TWS Nexus Air' })).toBeInTheDocument();
    expect(link('Fone Bluetooth Nexus Pulse ANC')).toBeNull();
    expect(link('Caixa de Som Portátil Nexus Boom')).toBeNull();
  });

  it('ordena por menor e maior preço e por popularidade', async () => {
    const { ui } = await renderApp('/produtos');
    await ready();
    expect(firstCardName()).toBe('Nexus Phone X1 128 GB'); // mais popular
    await ui.selectOptions(screen.getByLabelText('Ordenar por'), 'menor-preco');
    await waitFor(() => expect(firstCardName()).toBe('Cabo USB-C Trançado 2 m'));
    await ui.selectOptions(screen.getByLabelText('Ordenar por'), 'maior-preco');
    await waitFor(() => expect(firstCardName()).toBe('Notebook Gamer Nexus Titan 15,6"'));
    await ui.selectOptions(screen.getByLabelText('Ordenar por'), 'popularidade');
    await waitFor(() => expect(firstCardName()).toBe('Nexus Phone X1 128 GB'));
  });

  it('mostra estado vazio e permite limpar os filtros', async () => {
    const { ui } = await renderApp('/produtos?q=zzzzzz');
    expect(await screen.findByText('Nenhum produto encontrado')).toBeInTheDocument();
    await ui.click(screen.getAllByRole('button', { name: 'Limpar filtros' })[0]);
    expect(await ready()).toBeInTheDocument();
  });

  it('produto sem estoque é sinalizado e não pode ser adicionado', async () => {
    await renderApp('/produtos');
    await ready();
    expect(screen.getByRole('button', { name: 'Indisponível' })).toBeDisabled();
    expect(screen.getAllByText('Sem estoque').length).toBeGreaterThan(0);
  });
});

describe('Detalhes do produto (tela)', () => {
  it('mostra os dados do produto e os relacionados', async () => {
    await renderApp('/produtos/p-013');
    expect(await screen.findByRole('heading', { name: 'Monitor Nexus 27" QHD 165 Hz' })).toBeInTheDocument();
    expect(screen.getByText(/Entrega estimada/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Produtos relacionados' })).toBeInTheDocument();
    expect(link('Monitor Nexus 24" Full HD')).toBeInTheDocument();
  });

  it('não permite selecionar mais que o estoque', async () => {
    const { ui } = await renderApp('/produtos/p-016'); // estoque 3
    await screen.findByRole('heading', { name: 'Caixa de Som Portátil Nexus Boom' });
    const plus = screen.getByRole('button', { name: 'Aumentar quantidade' });
    for (let i = 0; i < 6; i += 1) await ui.click(plus);
    expect(screen.getByRole('spinbutton')).toHaveValue(3);
    expect(plus).toBeDisabled();
  });

  it('produto sem estoque mostra botão desabilitado', async () => {
    await renderApp('/produtos/p-009');
    expect(await screen.findByRole('button', { name: 'Produto indisponível' })).toBeDisabled();
  });

  it('produto inexistente mostra mensagem', async () => {
    await renderApp('/produtos/p-999');
    expect(await screen.findByText('Produto não encontrado')).toBeInTheDocument();
  });
});
