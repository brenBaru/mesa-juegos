import { useEffect } from "react";
import { X } from "lucide-react";

export function Modal({ open = true, onClose, title, eyebrow, children, footer, tone = "panel", wide = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`sheet ${tone} ${wide ? "sm:max-w-3xl" : ""} p-5 sm:p-6`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            {title && <h2 className="mt-1 text-2xl font-bold leading-tight text-bone">{title}</h2>}
          </div>
          {onClose && (
            <button type="button" onClick={onClose} className="btn btn-sm btn-icon btn-quiet" aria-label="Cerrar">
              <X size={18} />
            </button>
          )}
        </div>
        {children}
        {footer && <div className="mt-5">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmModal({ open, title, message, confirmLabel = "Confirmar", danger = false, onCancel, onConfirm, busy }) {
  return (
    <Modal open={open} onClose={onCancel} title={title} eyebrow={danger ? "Ojo" : "Confirmar"}>
      <p className="text-sm leading-6 text-bone/80">{message}</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} className="btn">
          Cancelar
        </button>
        <button type="button" disabled={busy} onClick={onConfirm} className={`btn ${danger ? "btn-ruby" : "btn-gold"}`}>
          {busy ? "..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
