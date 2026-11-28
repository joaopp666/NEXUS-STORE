import { useId, useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

export default function Field({ label, error, hint, type = 'text', ...inputProps }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;

  const input = (
    <input
      id={id}
      className="input"
      type={isPassword && visible ? 'text' : type}
      aria-invalid={error ? 'true' : 'false'}
      aria-describedby={describedBy}
      {...inputProps}
    />
  );

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {isPassword ? (
        <div className="input-wrap">
          {input}
          <button type="button" className="toggle" onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}>
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      ) : input}
      {error && <span id={`${id}-err`} className="field-error" role="alert"><AlertCircle size={14} />{error}</span>}
      {!error && hint && <span id={`${id}-hint`} className="field-hint">{hint}</span>}
    </div>
  );
}
