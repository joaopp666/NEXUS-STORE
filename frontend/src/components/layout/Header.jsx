import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { Search, ShoppingCart, User, Menu, X, LogOut, ClipboardList, UserCog, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="NEXUS STORE — página inicial">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#0b0c10" />
        <path d="M9 23V9l14 14V9" fill="none" stroke="#2457f5" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>NEXUS <b>STORE</b></span>
    </Link>
  );
}

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [term, setTerm] = useState(params.get('q') || '');
  const [navOpen, setNavOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => { setNavOpen(false); setMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    navigate(term.trim() ? `/produtos?q=${encodeURIComponent(term.trim())}` : '/produtos');
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Você saiu da sua conta.');
    navigate('/');
  };

  return (
    <>
      <div className="promo-strip">Loja de demonstração: pagamentos e entregas são simulados.</div>
      <header className="site-header">
        <div className="container header-row">
          <button type="button" className="icon-btn menu-toggle" aria-label="Abrir menu" aria-expanded={navOpen} onClick={() => setNavOpen((o) => !o)}>
            {navOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <Logo />
          <form className="search" role="search" onSubmit={submit}>
            <Search size={18} />
            <input className="input" type="search" placeholder="Buscar produtos" aria-label="Buscar produtos" value={term} onChange={(e) => setTerm(e.target.value)} />
          </form>
          <nav className={`main-nav${navOpen ? ' open' : ''}`} aria-label="Principal">
            <NavLink to="/" end>Início</NavLink>
            <NavLink to="/produtos">Produtos</NavLink>
            <NavLink to="/produtos?categoria=smartphones">Smartphones</NavLink>
            <NavLink to="/produtos?categoria=audio">Áudio</NavLink>
          </nav>
          <div className="header-actions">
            <div className="user-menu" ref={menuRef}>
              {user ? (
                <>
                  <button type="button" className="icon-btn" aria-label="Menu da conta" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}><User size={22} /></button>
                  {menuOpen && (
                    <div className="user-pop">
                      <div className="who"><strong>{user.name}</strong><span>{user.email}</span></div>
                      {isAdmin && <Link to="/admin"><LayoutDashboard size={16} />Painel administrativo</Link>}
                      {!isAdmin && <Link to="/pedidos"><ClipboardList size={16} />Meus pedidos</Link>}
                      {!isAdmin && <Link to="/perfil"><UserCog size={16} />Meu perfil</Link>}
                      <button type="button" onClick={handleLogout}><LogOut size={16} />Sair</button>
                    </div>
                  )}
                </>
              ) : (
                <Link to="/login" className="icon-btn" aria-label="Entrar"><User size={22} /></Link>
              )}
            </div>
            <Link to="/carrinho" className="icon-btn" aria-label={`Carrinho, ${count} itens`}>
              <ShoppingCart size={22} />
              {count > 0 && <span className="badge-count">{count}</span>}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
