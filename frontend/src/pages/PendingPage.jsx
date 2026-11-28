import { Link } from 'react-router-dom';
import { Hammer } from 'lucide-react';

// Marcador TEMPORÁRIO: rotas que serão implementadas nas próximas fases. Não simula funcionamento.
export default function PendingPage({ title, phase }) {
  return (
    <div className="container">
      <div className="pending">
        <Hammer size={32} color="var(--blue)" />
        <h2>{title}</h2>
        <p className="muted">Esta tela ainda não foi implementada. Ela será entregue na {phase}.</p>
        <Link to="/produtos" className="btn btn-primary">Continuar comprando</Link>
      </div>
    </div>
  );
}
