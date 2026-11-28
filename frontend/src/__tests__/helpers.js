import { initData } from '../services/bootstrap';
import { authService } from '../services/authService';
import { DEMO_ACCOUNTS } from '../data/seed';

export const ADDRESS = { zip: '38400-100', street: 'Rua das Flores', number: '10', complement: '', district: 'Centro', city: 'Uberlândia', state: 'MG' };

// Estado limpo e determinístico: apaga o localStorage e recria os dados fictícios.
export const resetData = () => { localStorage.clear(); initData(); };

export const loginCustomer = () => authService.login(DEMO_ACCOUNTS.customer.email, DEMO_ACCOUNTS.customer.password);
export const loginAdmin = () => authService.login(DEMO_ACCOUNTS.admin.email, DEMO_ACCOUNTS.admin.password);

export const registrationData = (over = {}) => ({
  name: 'João Pereira', email: 'joao@exemplo.com', cpf: '529.982.247-25', phone: '(34) 99999-0000',
  password: 'Senha1234', confirmPassword: 'Senha1234', ...over,
});

// Cria um cliente novo e já o autentica.
export async function newCustomer(over = {}) {
  const data = registrationData(over);
  await authService.register(data);
  return authService.login(data.email, data.password);
}

export const catchError = async (fn) => { try { await fn(); } catch (e) { return e; } return null; };
export const readProducts = () => JSON.parse(localStorage.getItem('nexus:products'));
export const stockOf = (id) => readProducts().find((p) => p.id === id)?.stock;
