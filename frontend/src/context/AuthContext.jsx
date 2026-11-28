import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // A sessão é lida de forma síncrona na primeira renderização (evita "piscar" a tela de login).
  const [user, setUser] = useState(() => authService.getSessionUser());

  const login = useCallback(async (email, password) => {
    const u = await authService.login(email, password);
    setUser(u);
    return u;
  }, []);

  const register = useCallback((values) => authService.register(values), []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  // Relê o usuário da sessão (usado após editar o perfil).
  const refreshUser = useCallback(() => setUser(authService.getSessionUser()), []);

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    login, register, logout, refreshUser,
  }), [user, login, register, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
