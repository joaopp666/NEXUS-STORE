import { onlyDigits } from './masks';

export const isValidEmail = (email = '') => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

export function isValidCpf(value = '') {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const calc = (len) => {
    let sum = 0;
    for (let i = 0; i < len; i += 1) sum += Number(cpf[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10]);
}

export const isValidPhone = (value = '') => {
  const d = onlyDigits(value);
  return d.length === 10 || d.length === 11;
};

// Critérios mínimos de senha (reutilizados na UI como checklist).
export const PASSWORD_RULES = [
  { id: 'len', label: 'Pelo menos 8 caracteres', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'Uma letra maiúscula', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'Uma letra minúscula', test: (p) => /[a-z]/.test(p) },
  { id: 'digit', label: 'Um número', test: (p) => /\d/.test(p) },
];
export const isStrongPassword = (p = '') => PASSWORD_RULES.every((r) => r.test(p));

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = 'Informe seu e-mail.';
  else if (!isValidEmail(email)) errors.email = 'Informe um e-mail válido.';
  if (!password) errors.password = 'Informe sua senha.';
  return errors;
}

export function validateRegister({ name, email, cpf, phone, password, confirmPassword }) {
  const errors = {};
  if (!name.trim()) errors.name = 'Informe seu nome completo.';
  else if (name.trim().split(/\s+/).length < 2) errors.name = 'Informe nome e sobrenome.';
  if (!email.trim()) errors.email = 'Informe seu e-mail.';
  else if (!isValidEmail(email)) errors.email = 'Informe um e-mail válido.';
  if (!cpf.trim()) errors.cpf = 'Informe seu CPF.';
  else if (!isValidCpf(cpf)) errors.cpf = 'CPF inválido.';
  if (!phone.trim()) errors.phone = 'Informe seu telefone.';
  else if (!isValidPhone(phone)) errors.phone = 'Informe um telefone com DDD.';
  if (!password) errors.password = 'Crie uma senha.';
  else if (!isStrongPassword(password)) errors.password = 'A senha não atende aos critérios abaixo.';
  if (!confirmPassword) errors.confirmPassword = 'Confirme a senha.';
  else if (confirmPassword !== password) errors.confirmPassword = 'As senhas não coincidem.';
  return errors;
}

// ---- Endereço, cartão (simulado) e perfil ----
import { UFS } from '../data/states';

export function validateAddress(a = {}) {
  const errors = {};
  if (onlyDigits(a.zip || '').length !== 8) errors.zip = 'Informe um CEP com 8 dígitos.';
  if (!a.street?.trim()) errors.street = 'Informe a rua.';
  if (!a.number?.trim()) errors.number = 'Informe o número.';
  if (!a.district?.trim()) errors.district = 'Informe o bairro.';
  if (!a.city?.trim()) errors.city = 'Informe a cidade.';
  if (!UFS.includes(a.state)) errors.state = 'Selecione o estado.';
  return errors;
}

export function passesLuhn(number = '') {
  const d = onlyDigits(number);
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i += 1) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0;
}

export function validateCard({ number = '', name = '', expiry = '', cvv = '' }, now = new Date()) {
  const errors = {};
  if (!passesLuhn(number)) errors.number = 'Número de cartão inválido.';
  if (name.trim().length < 3) errors.name = 'Informe o nome impresso no cartão.';
  const m = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) errors.expiry = 'Validade inválida (MM/AA).';
  else if (new Date(2000 + Number(m[2]), Number(m[1]), 1) <= now) errors.expiry = 'Cartão vencido.';
  if (!/^\d{3,4}$/.test(cvv)) errors.cvv = 'CVV inválido.';
  return errors;
}

export function validateProfile({ name = '', email = '', phone = '' }) {
  const errors = {};
  if (!name.trim()) errors.name = 'Informe seu nome completo.';
  else if (name.trim().split(/\s+/).length < 2) errors.name = 'Informe nome e sobrenome.';
  if (!email.trim()) errors.email = 'Informe seu e-mail.';
  else if (!isValidEmail(email)) errors.email = 'Informe um e-mail válido.';
  if (!phone.trim()) errors.phone = 'Informe seu telefone.';
  else if (!isValidPhone(phone)) errors.phone = 'Informe um telefone com DDD.';
  return errors;
}
