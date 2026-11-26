import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toast, setToast] = useState({ msg: '', show: false, type: 'info' });
  const timer = useRef();

  const showToast = useCallback((msg, type = 'info') => {
    clearTimeout(timer.current);
    setToast({ msg, show: true, type });
    timer.current = setTimeout(() => setToast(t => ({ ...t, show: false })), 2800);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className={`toast ${toast.show ? 'show' : ''} ${toast.type}`} role="status" aria-live="polite">
        {toast.msg}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
