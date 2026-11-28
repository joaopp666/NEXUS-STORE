import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="center-box container">
      <h1 style={{ fontSize: '3rem' }}>404</h1>
      <p className="muted">A página que você procura não existe.</p>
      <Link to="/" className="btn btn-primary">Ir para o início</Link>
    </div>
  );
}
