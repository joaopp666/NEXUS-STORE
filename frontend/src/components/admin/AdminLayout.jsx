import { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, ClipboardList, Users, Store, LogOut, Menu, X } from 'lucide-react';
import { Logo } from '../layout/Header';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/produtos', label: 'Produtos', icon: Package },
  { to: '/admin/pedidos', label: 'Pedidos', icon: ClipboardList },
  { to: '/admin/clientes', label: 'Clientes', icon: Users },
];

// Layout próprio do painel (não usa o cabeçalho/rodapé da loja).
export default function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const exit = async () => { await logout(); toast.success('Você saiu da sua conta.'); navigate('/login'); };

  return (
    <div className="admin-shell">
      <aside className={`admin-side${open ? ' open' : ''}`}>
        <div className="admin-brand"><Logo /><span className="admin-tag">Admin</span></div>
        <nav aria-label="Administração">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}><Icon size={18} />{label}</NavLink>
          ))}
        </nav>
        <div className="admin-side-foot">
          <Link to="/"><Store size={18} />Ver a loja</Link>
          <button type="button" onClick={exit}><LogOut size={18} />Sair</button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-top">
          <button type="button" className="icon-btn admin-menu" aria-label="Abrir menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? <X size={22} /> : <Menu size={22} />}</button>
          <span className="muted">Olá, <strong style={{ color: 'var(--ink)' }}>{user.name}</strong></span>
        </header>
        <div className="admin-content"><Outlet /></div>
      </div>
    </div>
  );
}
