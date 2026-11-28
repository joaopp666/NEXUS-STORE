import { Minus, Plus } from 'lucide-react';

// Mantém a quantidade sempre entre 1 e `max` (estoque) — RN03.
export default function QuantitySelector({ value, max, onChange, label = 'Quantidade' }) {
  const clamp = (n) => Math.min(Math.max(Number.isFinite(n) ? n : 1, 1), Math.max(max, 1));
  return (
    <div className="qty" role="group" aria-label={label}>
      <button type="button" aria-label="Diminuir quantidade" disabled={value <= 1} onClick={() => onChange(clamp(value - 1))}><Minus size={16} /></button>
      <input
        type="number" inputMode="numeric" min={1} max={max} value={value} aria-label={label}
        onChange={(e) => onChange(clamp(parseInt(e.target.value, 10)))}
      />
      <button type="button" aria-label="Aumentar quantidade" disabled={value >= max} onClick={() => onChange(clamp(value + 1))}><Plus size={16} /></button>
    </div>
  );
}
