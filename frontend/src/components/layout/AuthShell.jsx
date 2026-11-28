import { Logo } from './Header';

export default function AuthShell({ title, subtitle, children, asideTitle = 'Tecnologia com entrega simples.', asideText = 'Crie sua conta para montar o carrinho, acompanhar pedidos e salvar seus dados.' }) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <Logo />
        <div>
          <h2>{asideTitle}</h2>
          <p style={{ marginTop: '1rem' }}>{asideText}</p>
        </div>
      </aside>
      <section className="auth-main">
        <div className="auth-card">
          <h1>{title}</h1>
          {subtitle && <p className="sub">{subtitle}</p>}
          {children}
        </div>
      </section>
    </div>
  );
}
