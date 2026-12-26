import { useEffect, useRef } from 'react';

/**
 * Ref for an empty element just above a sticky filter bar. When the filters change while the reader is
 * further down, the page goes back there, so the result starts at its first row.
 */
export function useListTop(filters) {
  const ref = useRef(null);
  const before = useRef(filters);
  useEffect(() => {
    if (before.current === filters) return;
    before.current = filters;
    // The page scrolls to just below the fixed navigation.
    const nav = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    if (ref.current.getBoundingClientRect().top < nav) ref.current.scrollIntoView();
  }, [filters]);
  return ref;
}
