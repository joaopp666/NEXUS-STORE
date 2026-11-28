import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderApp } from './render';
import { customerService } from '../../services/customerService';

describe('Perfil do cliente (tela)', () => {
  it('exibe as informações e o endereço cadastrado', async () => {
    await renderApp('/perfil', { as: 'customer' });
    expect(await screen.findByText('Marina Albuquerque')).toBeInTheDocument();
    expect(screen.getByText('cliente@teste.com')).toBeInTheDocument();
    expect(screen.getByText('529.982.247-25')).toBeInTheDocument();
    expect(screen.getByText(/Av\. João Naves de Ávila, 2121/)).toBeInTheDocument();
  });

  it('edita as informações e persiste', async () => {
    const { ui, user } = await renderApp('/perfil', { as: 'customer' });
    await ui.click(await screen.findByRole('button', { name: 'Editar informações' }));
    expect(screen.getByLabelText('CPF')).toBeDisabled();
    await ui.clear(screen.getByLabelText('Nome completo'));
    await ui.type(screen.getByLabelText('Nome completo'), 'Marina Souza Lima');
    await ui.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('Informações atualizadas.')).toBeInTheDocument();
    expect(await screen.findByText('Marina Souza Lima')).toBeInTheDocument();
    expect((await customerService.getById(user.id)).name).toBe('Marina Souza Lima');
  });

  it('valida os campos antes de salvar', async () => {
    const { ui } = await renderApp('/perfil', { as: 'customer' });
    await ui.click(await screen.findByRole('button', { name: 'Editar informações' }));
    await ui.clear(screen.getByLabelText('Telefone'));
    await ui.clear(screen.getByLabelText('Nome completo'));
    await ui.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('Informe seu telefone.')).toBeInTheDocument();
    expect(screen.getByText('Informe seu nome completo.')).toBeInTheDocument();
  });

  it('não permite usar o e-mail de outra conta', async () => {
    const { ui } = await renderApp('/perfil', { as: 'customer' });
    await ui.click(await screen.findByRole('button', { name: 'Editar informações' }));
    await ui.clear(screen.getByLabelText('E-mail'));
    await ui.type(screen.getByLabelText('E-mail'), 'bia.nogueira@exemplo.com');
    await ui.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect((await screen.findAllByText('Este e-mail já está em uso.')).length).toBeGreaterThan(0);
  });

  it('cancelar a edição descarta as alterações', async () => {
    const { ui } = await renderApp('/perfil', { as: 'customer' });
    await ui.click(await screen.findByRole('button', { name: 'Editar informações' }));
    await ui.type(screen.getByLabelText('Nome completo'), ' XYZ');
    await ui.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByText(/XYZ/)).toBeNull();
  });

  it('adiciona e remove endereços', async () => {
    const { ui } = await renderApp('/perfil', { as: 'customer' });
    await ui.click(await screen.findByRole('button', { name: 'Novo endereço' }));
    await ui.type(screen.getByLabelText('CEP'), '01310100');
    await ui.type(screen.getByLabelText('Número'), '10');
    await ui.type(screen.getByLabelText('Rua'), 'Av Teste');
    await ui.type(screen.getByLabelText('Bairro'), 'Centro');
    await ui.type(screen.getByLabelText('Cidade'), 'São Paulo');
    await ui.selectOptions(screen.getByLabelText('Estado'), 'SP');
    await ui.click(screen.getByRole('button', { name: 'Salvar endereço' }));
    expect(await screen.findByText('Endereço salvo.')).toBeInTheDocument();
    expect(await screen.findByText(/Av Teste, 10/)).toBeInTheDocument();

    const removes = screen.getAllByRole('button', { name: 'Remover endereço' });
    await ui.click(removes[0]);
    await waitFor(() => expect(screen.queryByText(/Av\. João Naves de Ávila, 2121/)).toBeNull());
  });

  it('valida o endereço novo', async () => {
    const { ui } = await renderApp('/perfil', { as: 'customer' });
    await ui.click(await screen.findByRole('button', { name: 'Novo endereço' }));
    await ui.click(screen.getByRole('button', { name: 'Salvar endereço' }));
    expect(await screen.findByText('Informe um CEP com 8 dígitos.')).toBeInTheDocument();
    expect(screen.getByText('Selecione o estado.')).toBeInTheDocument();
  });
});
