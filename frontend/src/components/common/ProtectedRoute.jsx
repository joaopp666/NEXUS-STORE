
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Aguarda a verificação da sessão no backend.
  if (loading) {
    return (
      <div className="center-box container">
        <p>Verificando autenticação...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          message: 'Faça login para continuar.',
        }}
      />
    );
  }

  if (role && user.role !== role) {
    return (
      <div className="center-box container">
        <ShieldAlert size={40} color="var(--danger)" />
        <h2>Acesso negado</h2>
        <p className="muted">
          Sua conta não tem permissão para acessar esta área.
        </p>
        <Link to="/" className="btn btn-primary">
          Voltar à loja
        </Link>
      </div>
    );
  }

  return children;
}
