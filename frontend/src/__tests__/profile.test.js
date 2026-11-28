import { describe, it, expect, beforeEach } from 'vitest';
import { customerService } from '../services/customerService';
import { authService } from '../services/authService';
import { resetData, loginCustomer, loginAdmin, newCustomer, catchError, ADDRESS } from './helpers';

let user;
beforeEach(async () => { resetData(); user = await loginCustomer(); });

describe('Edição de perfil', () => {
  it('atualiza nome, e-mail e telefone e persiste', async () => {
    const updated = await customerService.updateProfile(user.id, { name: 'Marina Souza Lima', email: 'marina@novo.com', phone: '(34) 98888-7777' });
    expect(updated.name).toBe('Marina Souza Lima');
    expect(updated.email).toBe('marina@novo.com');
    expect(updated.phone).toBe('34988887777');
    expect(authService.getSessionUser().name).toBe('Marina Souza Lima'); // sessão reflete a alteração
    expect(JSON.parse(localStorage.getItem('nexus:users')).find((u) => u.id === user.id).name).toBe('Marina Souza Lima');
  });

  it('não altera o CPF nem o perfil de acesso', async () => {
    const updated = await customerService.updateProfile(user.id, { name: 'Marina Souza', email: user.email, phone: '34999887766', cpf: '00000000000', role: 'admin' });
    expect(updated.cpf).toBe('52998224725');
    expect(updated.role).toBe('customer');
  });

  it('valida os campos', async () => {
    const err = await catchError(() => customerService.updateProfile(user.id, { name: '', email: 'x', phone: '1' }));
    expect(Object.keys(err.fields).sort()).toEqual(['email', 'name', 'phone']);
  });

  it('impede usar o e-mail de outra conta', async () => {
    await newCustomer({ email: 'outra@exemplo.com' });
    await loginCustomer();
    const err = await catchError(() => customerService.updateProfile(user.id, { name: 'Marina Souza', email: 'outra@exemplo.com', phone: '34999887766' }));
    expect(err.fields.email).toBe('Este e-mail já está em uso.');
  });

  it('permite manter o próprio e-mail', async () => {
    const updated = await customerService.updateProfile(user.id, { name: 'Marina Souza', email: user.email, phone: '34999887766' });
    expect(updated.email).toBe(user.email);
  });

  it('cliente só edita o próprio perfil', async () => {
    const err = await catchError(() => customerService.updateProfile('u-0002', { name: 'Hacker Nome', email: 'h@h.com', phone: '34999887766' }));
    expect(err.message).toBe('Você só pode alterar as suas próprias informações.');
    expect((await customerService.getById('u-0002')).name).toBe('Carlos Eduardo Ramos');
  });

  it('administrador não edita perfis de clientes pelo serviço de perfil', async () => {
    await loginAdmin();
    const err = await catchError(() => customerService.updateProfile(user.id, { name: 'Outro Nome', email: user.email, phone: '34999887766' }));
    expect(err.message).toContain('próprias');
  });
});

describe('Endereços', () => {
  it('adiciona, edita e remove', async () => {
    let u = await customerService.saveAddress(user.id, ADDRESS);
    expect(u.addresses).toHaveLength(2);
    expect(u.addresses[1].zip).toBe('38400100');
    const id = u.addresses[1].id;
    u = await customerService.saveAddress(user.id, { ...ADDRESS, id, number: '99' });
    expect(u.addresses[1].number).toBe('99');
    expect(u.addresses).toHaveLength(2);
    u = await customerService.removeAddress(user.id, id);
    expect(u.addresses).toHaveLength(1);
  });

  it('valida o endereço', async () => {
    const err = await catchError(() => customerService.saveAddress(user.id, { ...ADDRESS, state: '', city: '' }));
    expect(Object.keys(err.fields).sort()).toEqual(['city', 'state']);
  });

  it('lista de clientes não expõe hash de senha', async () => {
    (await customerService.list()).forEach((c) => expect('passwordHash' in c).toBe(false));
  });
});
