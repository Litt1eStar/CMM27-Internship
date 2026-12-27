import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../lib/auth';
import { forgetCompany } from '../lib/companyMove';
import { withBase, withoutBase } from '../lib/section';
import { navigateWithTransition } from '../lib/transitions';

/** Turns a path like '/companies' into the address in the user's own section. */
function useAddress() {
  const { profile } = useAuth();
  return (to) => withBase(to, profile?.role === 'ADVISOR');
}

/** A normal link whose plain clicks animate the page change. onGo runs just before; links to a company use it to move the company along. */
export default function PageLink({ to, order, onGo, ...props }) {
  const navigate = useNavigate();
  const address = useAddress();
  const pathname = withoutBase(useLocation().pathname);
  function go(e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (to === pathname) return;
    if (onGo) onGo(e);
    else forgetCompany();
    navigateWithTransition(() => navigate(address(to)), to, { from: pathname, order });
  }
  return <Link to={address(to)} onClick={go} {...props} />;
}

/**
 * Back to where the user came from, or to `to` when this was the first page opened. It stays at the top of
 * the screen while a long page scrolls, on the right and with a dark background. Its container has to be as tall as the page.
 */
export function BackLink({ to }) {
  const navigate = useNavigate();
  const address = useAddress();
  const start = useRef(null); // where the button sits before it sticks
  const bar = useRef(null);
  const [floating, setFloating] = useState(false);
  useEffect(() => {
    // The bar sticks below the navigation, which is taller on wide screens.
    const wide = window.matchMedia('(min-width: 768px)');
    let observer;
    const watch = () => {
      observer?.disconnect();
      const line = Math.ceil(parseFloat(getComputedStyle(bar.current).top)) + 1;
      observer = new IntersectionObserver(([e]) => setFloating(!e.isIntersecting && e.boundingClientRect.top <= line), { rootMargin: `-${line}px 0px 0px` });
      observer.observe(start.current);
    };
    watch();
    wide.addEventListener('change', watch);
    return () => {
      observer.disconnect();
      wide.removeEventListener('change', watch);
    };
  }, []);
  return (
    <>
      <div ref={start} className="h-px" />
      <div ref={bar} className="back-bar">
        <button type="button" className={`back ${floating ? 'floating' : ''}`}
          onClick={() => navigateWithTransition(navigate, window.history.state?.idx > 0 ? -1 : address(to))}>
          <BackArrow />กลับ
        </button>
      </div>
    </>
  );
}

const BackArrow = () => <span aria-hidden="true" className="text-xl leading-none">‹</span>;
