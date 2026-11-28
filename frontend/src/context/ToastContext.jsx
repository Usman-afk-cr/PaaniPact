import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CircleCheck, CircleExclamationPoint, Info, X } from 'lucide-react';
import './Toast.css';

/**
 * Lightweight toast notifications.
 *
 *   const toast = useToast();
 *   toast.success('Booking sent');
 *   toast.error('Could not save');
 */

const ToastContext = createContext(null);

const ICONS = { success: CircleCheck, error: CircleExclamationPoint, info: Info };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((toast) => toast.id !== id)), []);

  const show = useCallback(
    (type, message, duration = 3500) => {
      const id = ++counter.current;
      setToasts((list) => [...list.slice(-3), { id, type, message }]);
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );

  const api = useMemo(
    () => ({
      success: (message) => show('success', message),
      error: (message) => show('error', message, 5000),
      info: (message) => show('info', message),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-viewport" role="status" aria-live="polite">
        {toasts.map(({ id, type, message }) => {
          const Icon = ICONS[type];
          return (
            <div key={id} className={`toast toast--${type}`}>
              <Icon size={18} className="toast__icon" aria-hidden="true" />
              <span className="toast__message">{message}</span>
              <button type="button" className="toast__close" onClick={() => dismiss(id)} aria-label="Dismiss">
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>');
  return context;
}
