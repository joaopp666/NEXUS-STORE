import { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

// Modal de confirmação acessível (Esc fecha, foco inicial no botão seguro).
export default function ConfirmDialog({ title, message, confirmLabel = 'Confirmar', danger = false, loading = false, onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-msg">
        <AlertTriangle size={28} color={danger ? 'var(--danger)' : 'var(--blue)'} />
        <h3 id="dlg-title">{title}</h3>
        <p id="dlg-msg" className="muted">{message}</p>
        <div className="actions-row" style={{ marginTop: '1.2rem', justifyContent: 'flex-end' }}>
          <button type="button" ref={cancelRef} className="btn btn-outline" onClick={onCancel} disabled={loading}>Cancelar</button>
          <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-blue'}`} onClick={onConfirm} disabled={loading}>{loading ? 'Aguarde...' : confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
