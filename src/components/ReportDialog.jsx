import { useEffect, useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import { LIMITS } from '../lib/constants.js';

const REASONS = [
  'Spam or advertising',
  'Harassment or hate speech',
  'Misinformation',
  'Inappropriate content',
  'Other',
];

/**
 * Report dialog. `target` = { type: 'question'|'answer', id } or null.
 * Reports are only saved in this browser's LocalStorage — there is no server.
 */
export default function ReportDialog({ target, onClose, onSubmit }) {
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');

  const selectRef = useRef(null);
  useEffect(() => {
    if (target) {
      setReason(REASONS[0]);
      setDetails('');
      setError('');
      const previouslyFocused = document.activeElement;
      selectRef.current?.focus();
      const onKey = (e) => { if (e.key === 'Escape') onClose(); };
      document.addEventListener('keydown', onKey);
      return () => {
        document.removeEventListener('keydown', onKey);
        previouslyFocused?.focus?.();
      };
    }
    return undefined;
  }, [target, onClose]);

  if (!target) return null;

  const submit = (e) => {
    e.preventDefault();
    const full = details.trim() ? `${reason}: ${details.trim()}` : reason;
    if (full.length > LIMITS.reportReasonMax) {
      setError(`Please keep the report under ${LIMITS.reportReasonMax} characters.`);
      return;
    }
    onSubmit(target, full);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Report this ${target.type}`}
      onClick={onClose}
    >
      <form
        className="animate-modal-in w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-stone-900"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900 dark:text-white">
          <Flag className="h-5 w-5 text-brand-500" aria-hidden="true" />
          Report this {target.type}
        </h2>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
          Reports are saved only in this browser (there is no server or moderator).
          You can review them later in your Profile.
        </p>

        <label className="label mt-4" htmlFor="report-reason">Reason</label>
        <select
          ref={selectRef}
          id="report-reason"
          className="input"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        >
          {REASONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>

        <label className="label mt-4" htmlFor="report-details">Details (optional)</label>
        <textarea
          id="report-details"
          className="input"
          rows={3}
          maxLength={LIMITS.reportReasonMax}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Anything else we should note locally?"
        />
        {error && <p className="field-error">{error}</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost border border-stone-300 dark:border-stone-700" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">Save report</button>
        </div>
      </form>
    </div>
  );
}
