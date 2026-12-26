import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { haptic } from '../lib/feedback';
import { AlertIcon, CheckIcon } from './Icons';

const ToastContext = createContext(() => {});
/** toast('ข้อความ') or toast('ข้อความ', { error: true }) */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [message, setMessage] = useState(null);
  const show = useCallback((text, { error = false } = {}) => {
    haptic(error ? 'error' : 'success');
    setMessage({ text, error, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => setMessage(null), message.error ? 6000 : 3500);
    return () => clearTimeout(t);
  }, [message]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* Always in the page, so screen readers announce what appears in it. */}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[calc(80px+env(safe-area-inset-bottom))] z-40 flex justify-center md:bottom-8">
        {message && (
          <div key={message.id} className={`toast flex max-w-lg items-center gap-3 rounded px-4 py-3 font-medium text-white ${message.error ? 'bg-danger' : 'bg-ink'}`}>
            {message.error ? <AlertIcon /> : <CheckIcon />}
            {message.text}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
