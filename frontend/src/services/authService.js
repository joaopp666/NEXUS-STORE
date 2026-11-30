
import { apiRequest } from './api';
import { validateRegister } from '../utils/validators';

const TOKEN_KEY = 'nexus:token';

export class ServiceError extends Error {
  constructor(message, fields = {}) {
    super(message);
    this.fields = fields;
  }
}

function getErrorMessage(error) {
  if (typeof error === 'string') return error;

  if (Array.isArray(error)) {
    return error.map((item) => item.msg).filter(Boolean).join(' ');
  }

  return 'Não foi possível concluir a operação.';
}

export const authService = {
  async login(email, password) {
    try {
      const result = await apiRequest('/users/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      localStorage.setItem(TOKEN_KEY, result.access_token);

      try {
        return await apiRequest('/users/me');
      } catch (error) {
        localStorage.removeItem(TOKEN_KEY);
        throw error;
      }
    } catch (error) {
      throw new ServiceError(
        getErrorMessage(error.message) || 'Não foi possível entrar.'
      );
    }
  },

  async register(values) {
    const errors = validateRegister(values);

    if (Object.keys(errors).length) {
      throw new ServiceError('Corrija os campos destacados.', errors);
    }

    try {
      return await apiRequest('/users/register', {
        method: 'POST',
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim().toLowerCase(),
          password: values.password,
        }),
      });
    } catch (error) {
      throw new ServiceError(
        getErrorMessage(error.message) || 'Não foi possível criar a conta.'
      );
    }
  },

  async requestPasswordReset() {
    throw new ServiceError('A recuperação de senha ainda não está disponível.');
  },

  async logout() {
    localStorage.removeItem(TOKEN_KEY);
  },

  async getSessionUser() {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) return null;

    try {
      return await apiRequest('/users/me');
    } catch (error) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
  },
};
