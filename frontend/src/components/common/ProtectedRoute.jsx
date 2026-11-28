import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

// PROTEÇÃO APENAS VISUAL (simulação). A autorização real deve ser feita e validada pelo backend.
export default function ProtectedRoute({ children, role }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname, message: 'Faça login para continuar.' }} />;
  }
  if (role && user.role !== role) {
    return (
      <div className="center-box container">
        <ShieldAlert size={40} color="var(--danger)" />
        <h2>Acesso negado</h2>
        <p className="muted">Sua conta não tem permissão para acessar esta área.</p>
        <Link to="/" className="btn btn-primary">Voltar à loja</Link>
      </div>
    );
  }
  return children;
}
