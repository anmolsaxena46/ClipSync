import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import Modal from '../components/Modal.jsx';

const ConfirmContext = createContext(null);

// Promise-based replacement for window.confirm(): `if (await confirm({...})) { ... }`
export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback((opts) => new Promise((resolve) => {
    resolver.current = resolve;
    setState(opts);
  }), []);

  const close = (result) => {
    resolver.current?.(result);
    resolver.current = null;
    setState(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <Modal title={state.title || 'Are you sure?'} icon={AlertTriangle} onClose={() => close(false)}>
          <p className="muted text-sm">{state.message}</p>
          <div className="flex justify-end gap-2">
            <button className="btn-ghost px-4 py-2" onClick={() => close(false)}>Cancel</button>
            <button
              className={state.danger ? 'btn-danger px-4 py-2' : 'btn-primary'}
              onClick={() => close(true)}
              autoFocus
            >
              {state.confirmLabel || 'Confirm'}
            </button>
          </div>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
