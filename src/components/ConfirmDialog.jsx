import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

/**
 * Reusable confirmation dialog.
 * `dialog` = { title, message, confirmLabel, danger, onConfirm } or null.
 */
export default function ConfirmDialog({ dialog, onClose }) {
  useEffect(() => {
    if (!dialog) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [dialog, onClose]);

  if (!dialog) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={dialog.title}
      onClick={onClose}
    >
      <div
        className="animate-modal-in w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className="rounded-full bg-red-100 p-2 dark:bg-red-500/10">
            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-stone-900 dark:text-white">
              {dialog.title}
            </h2>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">{dialog.message}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost border border-stone-300 dark:border-stone-700" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={
              dialog.danger
                ? 'inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500'
                : 'btn-primary'
            }
            onClick={() => {
              dialog.onConfirm();
              onClose();
            }}
          >
            {dialog.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
