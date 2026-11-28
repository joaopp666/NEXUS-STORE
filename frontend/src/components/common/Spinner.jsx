import { Loader2 } from 'lucide-react';

export default function Spinner({ label = 'Carregando...' }) {
  return (
    <div className="center-box" role="status">
      <Loader2 className="spin" size={28} />
      <span className="muted">{label}</span>
    </div>
  );
}
