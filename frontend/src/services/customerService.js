// Futuro mapeamento: GET /customers (admin), GET /customers/{id}, PATCH /customers/me, POST/PATCH/DELETE /customers/me/addresses
import { delay } from './storage';
import { readUsers, writeUsers, sanitizeUser } from './userStore';
import { authService, ServiceError } from './authService';
import { validateProfile, validateAddress } from '../utils/validators';
import { onlyDigits } from '../utils/masks';

// O cliente só pode alterar os próprios dados (a verificação real deve estar no backend).
function assertSelf(userId) {
  const session = authService.getSessionUser();
  if (!session || session.id !== userId) throw new ServiceError('Você só pode alterar as suas próprias informações.');
}

const updateUserRecord = (userId, fn) => {
  const users = readUsers();
  const next = users.map((u) => (u.id === userId ? fn(u) : u));
  writeUsers(next);
  return sanitizeUser(next.find((u) => u.id === userId));
};

export const customerService = {
  async list() {
    await delay(150);
    return readUsers().filter((u) => u.role === 'customer').map(sanitizeUser);
  },
  async getById(id) {
    return sanitizeUser(readUsers().find((u) => u.id === id));
  },

  async updateProfile(userId, { name, email, phone }) {
    assertSelf(userId);
    await delay(400);
    const errors = validateProfile({ name, email, phone });
    if (Object.keys(errors).length) throw new ServiceError('Corrija os campos destacados.', errors);
    const taken = readUsers().some((u) => u.id !== userId && u.email.toLowerCase() === email.trim().toLowerCase());
    if (taken) throw new ServiceError('Este e-mail já está em uso.', { email: 'Este e-mail já está em uso.' });
    return updateUserRecord(userId, (u) => ({ ...u, name: name.trim(), email: email.trim().toLowerCase(), phone: onlyDigits(phone) }));
  },

  async saveAddress(userId, address) {
    assertSelf(userId);
    await delay(300);
    const errors = validateAddress(address);
    if (Object.keys(errors).length) throw new ServiceError('Corrija os campos destacados.', errors);
    const clean = { ...address, zip: onlyDigits(address.zip) };
    return updateUserRecord(userId, (u) => {
      const exists = clean.id && u.addresses.some((a) => a.id === clean.id);
      const addresses = exists
        ? u.addresses.map((a) => (a.id === clean.id ? clean : a))
        : [...u.addresses, { ...clean, id: `a-${Date.now().toString(36)}` }];
      return { ...u, addresses };
    });
  },

  async removeAddress(userId, addressId) {
    assertSelf(userId);
    return updateUserRecord(userId, (u) => ({ ...u, addresses: u.addresses.filter((a) => a.id !== addressId) }));
  },
};
