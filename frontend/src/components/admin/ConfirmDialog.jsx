import { useEffect, useRef } from 'react';

// Browser ke confirm() ki jagah apna dialog — mobile par bhi ek jaisa dikhta hai.
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Haan', danger = false, busy = false, onConfirm, onCancel }) {
  const btnRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    btnRef.current?.focus();
    const onKey = e => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title" onClick={e => e.stopPropagation()}>
        <h3 id="confirm-title">{title}</h3>
        {message && <p>{message}</p>}
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={onCancel} disabled={busy}>Rehne dein</button>
          <button ref={btnRef} className={`btn ${danger ? 'btn-danger' : 'btn-gold'}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Ruko…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
