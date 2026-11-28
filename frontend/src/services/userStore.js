// Repositório interno de usuários (inclui passwordHash). Usado só por authService e customerService.
import { storage } from './storage';

export const readUsers = () => storage.read('users', []);
export const writeUsers = (users) => storage.write('users', users);

// Remove dados sensíveis antes de entregar o usuário à interface.
export const sanitizeUser = (user) => {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
};
