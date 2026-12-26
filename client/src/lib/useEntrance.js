import { useEffect, useState } from 'react';

const seen = new Set();

/** 'enter' the first time something opens in this visit, then '': going back to a page stays instant. */
export function useEntrance(key) {
  const [on, setOn] = useState(() => !seen.has(key));
  useEffect(() => {
    seen.add(key);
    // Taken off once it has played, so rows added later by a filter don't slide in.
    const t = setTimeout(() => setOn(false), 2000);
    return () => clearTimeout(t);
  }, [key]);
  return on ? 'enter' : '';
}

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
