import { describe, it, expect, beforeEach } from 'vitest';
import { authService } from '../services/authService';
import { resetData, registrationData, loginCustomer, loginAdmin, catchError } from './helpers';

beforeEach(resetData);

describe('Cadastro de cliente (RN01)', () => {
  it('cadastra um cliente com perfil "customer" e permite o login em seguida', async () => {
    const created = await authService.register(registrationData());
    expect(created.role).toBe('customer');
    expect(created.cpf).toBe('52998224725');
    expect(created.phone).toBe('34999990000');
    const logged = await authService.login('joao@exemplo.com', 'Senha1234');
    expect(logged.id).toBe(created.id);
  });

  it('impede e-mail já cadastrado, ignorando maiúsculas', async () => {
    const err = await catchError(() => authService.register(registrationData({ email: 'CLIENTE@teste.com' })));
    expect(err.message).toBe('Este e-mail já está cadastrado.');
    expect(err.fields.email).toBe('Este e-mail já está cadastrado.');
  });

  it('impede cadastrar o mesmo e-mail duas vezes', async () => {
    await authService.register(registrationData());
    const err = await catchError(() => authService.register(registrationData()));
    expect(err.fields.email).toBeTruthy();
  });

  it('valida campos obrigatórios, CPF, senha forte e confirmação', async () => {
    const empty = await catchError(() => authService.register(registrationData({ name: '', email: '', cpf: '', phone: '', password: '', confirmPassword: '' })));
    expect(Object.keys(empty.fields).sort()).toEqual(['confirmPassword', 'cpf', 'email', 'name', 'password', 'phone']);
    expect((await catchError(() => authService.register(registrationData({ cpf: '111.111.111-11' })))).fields.cpf).toBe('CPF inválido.');
    expect((await catchError(() => authService.register(registrationData({ password: 'abc', confirmPassword: 'abc' })))).fields.password).toBeTruthy();
    expect((await catchError(() => authService.register(registrationData({ confirmPassword: 'Outra1234' })))).fields.confirmPassword).toBe('As senhas não coincidem.');
    expect((await catchError(() => authService.register(registrationData({ email: 'sem-arroba' })))).fields.email).toBeTruthy();
  });

  it('o cadastro público nunca cria administradores', async () => {
    const created = await authService.register(registrationData({ role: 'admin' }));
    expect(created.role).toBe('customer');
  });
});

describe('Login e logout', () => {
  it('autentica o cliente fictício', async () => {
    const user = await loginCustomer();
    expect(user.role).toBe('customer');
    expect(authService.getSessionUser().email).toBe('cliente@teste.com');
  });

  it('autentica o administrador fictício', async () => {
    const user = await loginAdmin();
    expect(user.role).toBe('admin');
    expect(authService.getSessionUser().role).toBe('admin');
  });

  it('rejeita senha incorreta e e-mail inexistente com a mesma mensagem', async () => {
    expect((await catchError(() => authService.login('cliente@teste.com', 'errada'))).message).toBe('E-mail ou senha incorretos.');
    expect((await catchError(() => authService.login('nao@existe.com', 'Cliente@123'))).message).toBe('E-mail ou senha incorretos.');
    expect(authService.getSessionUser()).toBeNull();
  });

  it('logout encerra a sessão', async () => {
    await loginCustomer();
    await authService.logout();
    expect(authService.getSessionUser()).toBeNull();
  });
});

describe('Segurança dos dados fictícios', () => {
  it('não devolve o hash da senha para a interface', async () => {
    const user = await loginCustomer();
    expect('passwordHash' in user).toBe(false);
    expect('passwordHash' in authService.getSessionUser()).toBe(false);
  });

  it('não grava senhas em texto puro no localStorage', async () => {
    await authService.register(registrationData());
    const raw = Object.keys(localStorage).map((k) => localStorage.getItem(k)).join('|');
    expect(raw).not.toContain('Cliente@123');
    expect(raw).not.toContain('Admin@123');
    expect(raw).not.toContain('Senha1234');
  });

  it('recuperação de senha responde igual para e-mails existentes e inexistentes', async () => {
    const a = await authService.requestPasswordReset('cliente@teste.com');
    const b = await authService.requestPasswordReset('ninguem@teste.com');
    expect(Object.keys(a)).toEqual(Object.keys(b));
  });
});
