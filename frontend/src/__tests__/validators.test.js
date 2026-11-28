import { describe, it, expect } from 'vitest';
import { isValidCpf, isValidEmail, isValidPhone, isStrongPassword, passesLuhn, validateCard, validateAddress, validateLogin } from '../utils/validators';
import { maskCpf, maskPhone, maskCep, maskCard, maskExpiry } from '../utils/masks';
import { canTransition, STATUS_TRANSITIONS, ORDER_STATUS } from '../utils/orderStatus';

describe('Validadores', () => {
  it('CPF', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(isValidCpf('52998224725')).toBe(true);
    expect(isValidCpf('111.111.111-11')).toBe(false);
    expect(isValidCpf('529.982.247-26')).toBe(false);
    expect(isValidCpf('123')).toBe(false);
    expect(isValidCpf('')).toBe(false);
  });
  it('e-mail', () => {
    ['a@b.co', 'nome.sobrenome@dominio.com.br'].forEach((e) => expect(isValidEmail(e)).toBe(true));
    ['', 'a', 'a@b', 'a b@c.com', '@c.com'].forEach((e) => expect(isValidEmail(e)).toBe(false));
  });
  it('telefone com DDD', () => {
    expect(isValidPhone('(34) 99999-0000')).toBe(true);
    expect(isValidPhone('(34) 3333-0000')).toBe(true);
    expect(isValidPhone('9999-0000')).toBe(false);
  });
  it('senha forte', () => {
    expect(isStrongPassword('Senha1234')).toBe(true);
    ['senha1234', 'SENHA1234', 'SenhaSenha', 'Se1'].forEach((p) => expect(isStrongPassword(p)).toBe(false));
  });
  it('login', () => {
    expect(Object.keys(validateLogin({ email: '', password: '' })).sort()).toEqual(['email', 'password']);
    expect(Object.keys(validateLogin({ email: 'a@b.com', password: 'x' }))).toHaveLength(0);
  });
  it('cartão (Luhn, validade, CVV)', () => {
    expect(passesLuhn('4111 1111 1111 1111')).toBe(true);
    expect(passesLuhn('4111 1111 1111 1112')).toBe(false);
    const now = new Date(2026, 5, 15);
    const ok = { number: '4111111111111111', name: 'Ana Souza', expiry: '12/30', cvv: '123' };
    expect(Object.keys(validateCard(ok, now))).toHaveLength(0);
    expect(validateCard({ ...ok, expiry: '05/26' }, now).expiry).toBe('Cartão vencido.');
    expect(validateCard({ ...ok, expiry: '13/30' }, now).expiry).toBeTruthy();
    expect(validateCard({ ...ok, cvv: '12' }, now).cvv).toBeTruthy();
    expect(validateCard({ ...ok, name: 'A' }, now).name).toBeTruthy();
  });
  it('endereço', () => {
    const ok = { zip: '38400100', street: 'Rua A', number: '1', district: 'Centro', city: 'Uberlândia', state: 'MG' };
    expect(Object.keys(validateAddress(ok))).toHaveLength(0);
    expect(Object.keys(validateAddress({})).sort()).toEqual(['city', 'district', 'number', 'state', 'street', 'zip']);
    expect(validateAddress({ ...ok, state: 'XX' }).state).toBeTruthy();
  });
});

describe('Máscaras', () => {
  it('formatam durante a digitação', () => {
    expect(maskCpf('52998224725')).toBe('529.982.247-25');
    expect(maskCpf('529')).toBe('529');
    expect(maskPhone('34999990000')).toBe('(34) 99999-0000');
    expect(maskPhone('3433330000')).toBe('(34) 3333-0000');
    expect(maskCep('38400100')).toBe('38400-100');
    expect(maskCard('4111111111111111')).toBe('4111 1111 1111 1111');
    expect(maskExpiry('1230')).toBe('12/30');
  });
});

describe('Fluxo de status', () => {
  it('permite apenas transições do fluxo', () => {
    expect(canTransition('awaiting_payment', 'payment_approved')).toBe(true);
    expect(canTransition('payment_approved', 'preparing')).toBe(true);
    expect(canTransition('preparing', 'shipped')).toBe(true);
    expect(canTransition('shipped', 'delivered')).toBe(true);
    expect(canTransition('awaiting_payment', 'delivered')).toBe(false);
    expect(canTransition('delivered', 'shipped')).toBe(false);
    expect(canTransition('shipped', 'cancelled')).toBe(false);
    expect(canTransition('cancelled', 'preparing')).toBe(false);
  });
  it('todo status do fluxo tem rótulo e regra de transição', () => {
    Object.keys(ORDER_STATUS).forEach((s) => expect(STATUS_TRANSITIONS[s]).toBeTruthy());
  });
});
