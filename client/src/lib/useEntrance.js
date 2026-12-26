import { useEffect, useState } from 'react';

const seen = new Set();

/**
 * 'enter' the first time something opens in this visit, then '': going back to a page stays instant.
 * Pass `ready` when the content has to load first, so the time to play starts once it is on screen.
 */
export function useEntrance(key, ready = true) {
  const [on, setOn] = useState(() => !seen.has(key));
  useEffect(() => {
    if (!ready) return undefined;
    seen.add(key);
    // Taken off once it has played, so rows added later by a filter don't slide in.
    const t = setTimeout(() => setOn(false), 2000);
    return () => clearTimeout(t);
  }, [key, ready]);
  return on ? 'enter' : '';
}

export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
