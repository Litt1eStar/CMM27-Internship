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
 * Back to where the user came from, or to `to` when this was the first page opened. Once it is scrolled
 * out of sight, a floating copy takes its place.
 */
export function BackLink({ to }) {
  const navigate = useNavigate();
  const ref = useRef(null);
  const [floating, setFloating] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([e]) => setFloating(!e.isIntersecting && e.boundingClientRect.top < 0));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const back = () => navigateWithTransition(navigate, window.history.state?.idx > 0 ? -1 : to);
  return (
    <>
      <button ref={ref} type="button" className="link -ml-1 inline-flex min-h-11 items-center gap-1 no-underline" onClick={back}><BackArrow />กลับ</button>
      <button type="button" className={`float-back ${floating ? 'on' : ''}`} onClick={back}><BackArrow />กลับ</button>
    </>
  );
}

const BackArrow = () => <span aria-hidden="true" className="text-xl leading-none">‹</span>;
