import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderApp } from './render';

describe('Controle de acesso por perfil (simulação visual)', () => {
  it('visitante que abre o carrinho é enviado ao login', async () => {
    await renderApp('/carrinho');
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByText('Faça login para continuar.')).toBeInTheDocument();
  });

  it.each(['/checkout', '/pedidos', '/perfil', '/admin'])('visitante em %s é enviado ao login', async (path) => {
    await renderApp(path);
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('cliente digitando /admin na URL recebe "Acesso negado"', async () => {
    await renderApp('/admin', { as: 'customer' });
    expect(await screen.findByRole('heading', { name: 'Acesso negado' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument();
  });

  it.each(['/admin/produtos', '/admin/pedidos', '/admin/clientes', '/admin/produtos/novo'])('cliente em %s é bloqueado', async (path) => {
    await renderApp(path, { as: 'customer' });
    expect(await screen.findByRole('heading', { name: 'Acesso negado' })).toBeInTheDocument();
  });

  it('administrador não acessa o carrinho de compras', async () => {
    await renderApp('/carrinho', { as: 'admin' });
    expect(await screen.findByRole('heading', { name: 'Acesso negado' })).toBeInTheDocument();
  });

  it('administrador não consegue adicionar produtos ao carrinho', async () => {
    const { ui } = await renderApp('/produtos', { as: 'admin' });
    await ui.click((await screen.findAllByRole('button', { name: /Adicionar ao carrinho/ }))[0]);
    expect(await screen.findByText(/Contas administrativas não realizam compras/)).toBeInTheDocument();
  });

  it('visitante que tenta adicionar ao carrinho é enviado ao login', async () => {
    const { ui } = await renderApp('/produtos');
    await ui.click((await screen.findAllByRole('button', { name: /Adicionar ao carrinho/ }))[0]);
    expect(await screen.findByText('Entre na sua conta para adicionar produtos ao carrinho.')).toBeInTheDocument();
  });

  it('cliente não abre o pedido de outro cliente digitando a URL', async () => {
    await renderApp('/pedidos/NX-9002', { as: 'customer' }); // pedido do cliente u-0002
    expect(await screen.findByText('Você não tem permissão para ver este pedido.')).toBeInTheDocument();
  });

  it('rota inexistente mostra 404', async () => {
    await renderApp('/nao-existe');
    expect(await screen.findByText('404')).toBeInTheDocument();
  });
});
