// Futuro mapeamento: POST /auth/login, POST /auth/register, POST /auth/logout, GET /auth/me
// IMPORTANTE: esta autenticação é uma SIMULAÇÃO. A autorização real (JWT, sessões, permissões por
// perfil) deve ser implementada e validada pelo backend. O front apenas esconde/exibe interfaces.
import { storage, delay } from './storage';
import { readUsers, writeUsers, sanitizeUser } from './userStore';
import { demoHash } from '../utils/hash';
import { onlyDigits } from '../utils/masks';
import { validateRegister } from '../utils/validators';

const SESSION_KEY = 'session';

export class ServiceError extends Error {
  constructor(message, fields = {}) {
    super(message);
    this.fields = fields;
  }
}

export const authService = {
  async login(email, password) {
    await delay(600);
    const user = readUsers().find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || user.passwordHash !== demoHash(password)) {
      throw new ServiceError('E-mail ou senha incorretos.');
    }
    storage.write(SESSION_KEY, { userId: user.id });
    return sanitizeUser(user);
  },

  async register(values) {
    await delay(600);
    const errors = validateRegister(values);
    if (Object.keys(errors).length) throw new ServiceError('Corrija os campos destacados.', errors);

    const users = readUsers();
    if (users.some((u) => u.email.toLowerCase() === values.email.trim().toLowerCase())) {
      throw new ServiceError('Este e-mail já está cadastrado.', { email: 'Este e-mail já está cadastrado.' });
    }
    const user = {
      id: `u-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      cpf: onlyDigits(values.cpf),
      phone: onlyDigits(values.phone),
      role: 'customer', // o cadastro público NUNCA cria administradores
      passwordHash: demoHash(values.password),
      addresses: [],
      createdAt: new Date().toISOString(),
    };
    writeUsers([...users, user]);
    return sanitizeUser(user);
  },

  async requestPasswordReset(email) {
    await delay(600);
    // Simulação: nenhum e-mail é enviado. Resposta idêntica exista ou não a conta (evita enumeração de usuários).
    return { email: email.trim() };
  },

  async logout() {
    storage.remove(SESSION_KEY);
  },

  getSessionUser() {
    const session = storage.read(SESSION_KEY);
    if (!session) return null;
    return sanitizeUser(readUsers().find((u) => u.id === session.userId));
  },
};
