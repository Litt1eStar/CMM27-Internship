import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState } from 'react';
import { CloseIcon } from './Icons';

const DISMISS_DISTANCE = 110; // px dragged down
const CLOSE_MS = 180; // .sheet.closing in index.css

const CloseContext = createContext(null);

/** A button inside a Sheet that closes it. */
export const CloseButton = (props) => <button type="button" className="btn btn-line" onClick={useContext(CloseContext)} {...props} />;

/** Opens a <dialog> as modal while mounted: the browser traps focus and returns it afterwards. */
export function useModal() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    el.showModal();
    el.querySelector('[data-autofocus]')?.focus();
    return () => el.close();
  }, []);
  return ref;
}

/**
 * Bottom sheet on phones (drag the handle down to close), centred dialog from 768px.
 * onClose undefined (e.g. while saving) means it can't be closed. onSubmit makes it a form.
 */
export default function Sheet({ title, onClose, onSubmit, footer, children }) {
  const ref = useModal();
  const drag = useRef(null);
  const [closing, setClosing] = useState(false);

  const close = useCallback(() => {
    if (!onClose) return;
    setClosing(true);
    setTimeout(onClose, CLOSE_MS);
  }, [onClose]);

  const move = (e) => {
    if (drag.current === null) return;
    ref.current.style.transform = `translateY(${Math.max(0, e.clientY - drag.current)}px)`;
  };
  const drop = (e) => {
    if (drag.current === null) return;
    const distance = e.clientY - drag.current;
    drag.current = null;
    ref.current.style.transform = '';
    if (distance > DISMISS_DISTANCE) close();
  };

  const Body = onSubmit ? 'form' : 'div';
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={`sheet ${closing ? 'closing' : ''}`}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClose={() => {
        // The browser may close it without asking (second Escape). Follow, or reopen while saving.
        if (ref.current?.open || closing) return;
        if (onClose) onClose();
        else ref.current?.showModal();
      }}
      onPointerDown={(e) => e.target === e.currentTarget && close()}
    >
      <CloseContext.Provider value={close}>
        <div className="flex h-6 flex-none cursor-grab touch-none items-center justify-center md:hidden"
          onPointerDown={(e) => { drag.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
          <span className="h-1 w-10 rounded bg-edge" />
        </div>
        <Body className="flex min-h-0 flex-col" {...(onSubmit && { noValidate: true, onSubmit: (e) => { e.preventDefault(); onSubmit(); } })}>
          <div className="flex items-start gap-3 px-4 pb-2 md:px-6 md:pt-5">
            <h2 className="flex-1 pt-1.5 text-[22px] leading-snug font-semibold">{title}</h2>
            <button type="button" aria-label="ปิด" disabled={!onClose} onClick={close}
              className="-mr-2 flex size-11 items-center justify-center rounded hover:bg-wash"><CloseIcon /></button>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pt-1 pb-5 md:px-6">{children}</div>
          {footer && (
            <div className="grid grid-cols-[1fr_1.6fr] gap-3 border-t border-line px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] md:px-6 md:pb-5">{footer}</div>
          )}
        </Body>
      </CloseContext.Provider>
    </dialog>
  );
}
