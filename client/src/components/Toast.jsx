import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { haptic } from '../lib/feedback';
import { AlertIcon, CheckIcon } from './Icons';

const ToastContext = createContext(() => {});
/** toast('ข้อความ'), with { error: true } or { action: { label, run } } for a button like เลิกทำ. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [message, setMessage] = useState(null);
  const show = useCallback((text, { error = false, action } = {}) => {
    if (!action) haptic(error ? 'error' : 'success');
    setMessage({ text, error, action, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(() => setMessage(null), message.error || message.action ? 6000 : 3500);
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
            {message.action && (
              <button type="button" className="pointer-events-auto -my-3 -mr-4 min-h-12 border-l border-white/25 px-4 font-semibold underline underline-offset-4 focus-visible:outline-white"
                onClick={() => { message.action.run(); setMessage(null); }}>{message.action.label}</button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
