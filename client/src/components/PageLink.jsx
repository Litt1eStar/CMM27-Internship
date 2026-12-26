import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { navigateWithTransition } from '../lib/transitions';

/** A normal link whose plain clicks animate the page change. onGo runs just before. */
export default function PageLink({ to, order, onGo, ...props }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  function go(e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onGo?.(e);
    if (to !== pathname) navigateWithTransition(navigate, to, { from: pathname, order });
  }
  return <Link to={to} onClick={go} {...props} />;
}

/**
 * Back to where the user came from, or to `to` when this was the first page opened. It stays at the top of
 * the screen while a long page scrolls, on the right and with a dark background. Its container has to be as tall as the page.
 */
export function BackLink({ to }) {
  const navigate = useNavigate();
  const start = useRef(null); // where the button sits before it sticks
  const [floating, setFloating] = useState(false);
  useEffect(() => {
    // 11px: where .back-bar sticks (index.css).
    const observer = new IntersectionObserver(([e]) => setFloating(!e.isIntersecting && e.boundingClientRect.top < 100), { rootMargin: '-11px 0px 0px' });
    observer.observe(start.current);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <div ref={start} className="h-px" />
      <div className="back-bar">
        <button type="button" className={`back ${floating ? 'floating' : ''}`}
          onClick={() => navigateWithTransition(navigate, window.history.state?.idx > 0 ? -1 : to)}>
          <BackArrow />กลับ
        </button>
      </div>
    </>
  );
}

const BackArrow = () => <span aria-hidden="true" className="text-xl leading-none">‹</span>;
