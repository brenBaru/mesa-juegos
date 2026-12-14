export function ToastMessage({ toast }) {
  if (!toast) return null;
  return (
    <div key={toast.id} className="toast" role="status" aria-live="polite">
      <span className="mr-2" aria-hidden="true">{toast.icon || "📜"}</span>
      {toast.message}
    </div>
  );
}
