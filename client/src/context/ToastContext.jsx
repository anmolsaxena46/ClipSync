import { createContext, useContext, useState, useCallback, useMemo, useRef } from 'react';
import { Check, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const STYLES = {
  success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500 dark:text-emerald-400',
  error: 'border-rose-500/30 bg-rose-500/10 text-rose-500 dark:text-rose-400',
  info: 'border-sky-500/30 bg-sky-500/10 text-sky-500 dark:text-sky-400',
};
const ICONS = { success: Check, error: AlertTriangle, info: Info };

// Replaces alert(): non-blocking badges in the corner (project requirement D8).
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback((type, message) => {
    const id = nextId.current++;
    setToasts((t) => [...t.slice(-3), { id, type, message }]);
    setTimeout(() => dismiss(id), 4000);
  }, [dismiss]);

  const api = useMemo(() => ({
    success: (m) => push('success', m),
    error: (m) => push('error', m),
    info: (m) => push('info', m),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => {
          const Icon = ICONS[t.type];
          return (
            <div key={t.id} className={`pointer-events-auto flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium shadow-xl backdrop-blur ${STYLES[t.type]}`}>
              <Icon className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
              <span className="flex-1 break-words">{t.message}</span>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss"><X className="h-3.5 w-3.5 opacity-70" /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
