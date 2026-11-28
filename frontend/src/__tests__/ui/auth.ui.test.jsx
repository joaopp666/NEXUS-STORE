import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderApp } from './render';

const homeHeading = () => screen.findByRole('heading', { name: /Equipamentos para trabalhar/ });

describe('Cadastro (tela)', () => {
  it('cadastra um cliente e em seguida entra com a nova conta', async () => {
    const { ui } = await renderApp('/cadastro');
    await ui.type(screen.getByLabelText('Nome completo'), 'João Pereira');
    await ui.type(screen.getByLabelText('E-mail'), 'joao@exemplo.com');
    await ui.type(screen.getByLabelText('CPF'), '52998224725');
    await ui.type(screen.getByLabelText('Telefone'), '34999990000');
    await ui.type(screen.getByLabelText('Senha'), 'Senha1234');
    await ui.type(screen.getByLabelText('Confirmar senha'), 'Senha1234');
    await ui.click(screen.getByRole('button', { name: 'Cadastrar' }));

    expect(await screen.findByText(/Conta criada com sucesso/)).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveValue('joao@exemplo.com');
    await ui.type(screen.getByLabelText('Senha'), 'Senha1234');
    await ui.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await homeHeading()).toBeInTheDocument();
  });

  it('aplica máscara de CPF e telefone', async () => {
    const { ui } = await renderApp('/cadastro');
    await ui.type(screen.getByLabelText('CPF'), '52998224725');
    await ui.type(screen.getByLabelText('Telefone'), '34999990000');
    expect(screen.getByLabelText('CPF')).toHaveValue('529.982.247-25');
    expect(screen.getByLabelText('Telefone')).toHaveValue('(34) 99999-0000');
  });

  it('mostra erro ao usar um e-mail já cadastrado', async () => {
    const { ui } = await renderApp('/cadastro');
    await ui.type(screen.getByLabelText('Nome completo'), 'Outra Pessoa');
    await ui.type(screen.getByLabelText('E-mail'), 'cliente@teste.com');
    await ui.type(screen.getByLabelText('CPF'), '52998224725');
    await ui.type(screen.getByLabelText('Telefone'), '34999990000');
    await ui.type(screen.getByLabelText('Senha'), 'Senha1234');
    await ui.type(screen.getByLabelText('Confirmar senha'), 'Senha1234');
    await ui.click(screen.getByRole('button', { name: 'Cadastrar' }));
    expect((await screen.findAllByText('Este e-mail já está cadastrado.')).length).toBeGreaterThan(0);
  });

  it('valida campos obrigatórios, CPF e confirmação de senha', async () => {
    const { ui } = await renderApp('/cadastro');
    await ui.click(screen.getByRole('button', { name: 'Cadastrar' }));
    expect(await screen.findByText('Informe seu nome completo.')).toBeInTheDocument();
    expect(screen.getByText('Informe seu CPF.')).toBeInTheDocument();
    expect(screen.getByText('Crie uma senha.')).toBeInTheDocument();

    await ui.type(screen.getByLabelText('CPF'), '11111111111');
    await ui.type(screen.getByLabelText('Senha'), 'Senha1234');
    await ui.type(screen.getByLabelText('Confirmar senha'), 'Diferente1');
    await ui.click(screen.getByRole('button', { name: 'Cadastrar' }));
    expect(await screen.findByText('CPF inválido.')).toBeInTheDocument();
    expect(screen.getByText('As senhas não coincidem.')).toBeInTheDocument();
  });

  it('mostra o checklist de critérios da senha', async () => {
    const { ui } = await renderApp('/cadastro');
    const list = screen.getByRole('list', { name: 'Critérios da senha' });
    expect(list.querySelectorAll('li.ok')).toHaveLength(0);
    await ui.type(screen.getByLabelText('Senha'), 'Senha1234');
    expect(list.querySelectorAll('li.ok')).toHaveLength(4);
  });
});

describe('Login e logout (tela)', () => {
  it('entra como cliente e vai para a loja', async () => {
    const { ui } = await renderApp('/login');
    await ui.type(screen.getByLabelText('E-mail'), 'cliente@teste.com');
    await ui.type(screen.getByLabelText('Senha'), 'Cliente@123');
    await ui.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await homeHeading()).toBeInTheDocument();
  });

  it('entra como administrador e vai para o painel', async () => {
    const { ui } = await renderApp('/login');
    await ui.type(screen.getByLabelText('E-mail'), 'admin@nexusstore.com');
    await ui.type(screen.getByLabelText('Senha'), 'Admin@123');
    await ui.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('mostra erro para credenciais inválidas', async () => {
    const { ui } = await renderApp('/login');
    await ui.type(screen.getByLabelText('E-mail'), 'cliente@teste.com');
    await ui.type(screen.getByLabelText('Senha'), 'errada');
    await ui.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('E-mail ou senha incorretos.')).toBeInTheDocument();
  });

  it('valida campos vazios', async () => {
    const { ui } = await renderApp('/login');
    await ui.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Informe seu e-mail.')).toBeInTheDocument();
    expect(screen.getByText('Informe sua senha.')).toBeInTheDocument();
  });

  it('alterna a visibilidade da senha', async () => {
    const { ui } = await renderApp('/login');
    const input = screen.getByLabelText('Senha');
    expect(input).toHaveAttribute('type', 'password');
    await ui.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Ocultar senha' })).toBeInTheDocument();
  });

  it('o login leva à página de origem quando veio de uma rota protegida', async () => {
    const { ui } = await renderApp('/perfil');
    expect(await screen.findByText('Faça login para continuar.')).toBeInTheDocument();
    await ui.type(screen.getByLabelText('E-mail'), 'cliente@teste.com');
    await ui.type(screen.getByLabelText('Senha'), 'Cliente@123');
    await ui.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('heading', { name: 'Meu perfil' })).toBeInTheDocument();
  });

  it('logout encerra a sessão', async () => {
    const { ui } = await renderApp('/', { as: 'customer' });
    await homeHeading();
    await ui.click(screen.getByRole('button', { name: 'Menu da conta' }));
    await ui.click(screen.getByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('link', { name: 'Entrar' })).toBeInTheDocument();
    expect(localStorage.getItem('nexus:session')).toBeNull();
  });
});
