import { useEffect } from 'react';
import { X } from 'lucide-react';

// Shared overlay: closes on Escape and backdrop click unless `locked` (e.g. forced password change).
export default function Modal({ title, icon: Icon, onClose, locked = false, children, maxWidth = 'max-w-md' }) {
  useEffect(() => {
    if (locked) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [locked, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => { if (!locked && e.target === e.currentTarget) onClose?.(); }}
      role="dialog"
      aria-modal="true"
    >
      <div className={`card w-full ${maxWidth} space-y-5 p-6 shadow-2xl`}>
        <div className="divider flex items-center justify-between border-b pb-3">
          <h3 className="flex items-center gap-2 text-base font-bold">
            {Icon && <Icon className="h-4 w-4 text-emerald-500" />} {title}
          </h3>
          {!locked && (
            <button onClick={onClose} className="muted hover:text-slate-900 dark:hover:text-slate-200" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
