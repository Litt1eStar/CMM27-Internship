import { useCallback, useEffect, useRef, useState } from 'react';
import { errorText } from './errors';

// Last answer per key, so going back shows the page at once (and at the same scroll position)
// while it refreshes. Cleared when the user signs out.
const cache = new Map();
export const clearData = () => cache.clear();

/** Shows `data` at once when `key` is opened next. It is still refreshed. */
export const primeData = (key, data) => cache.set(key, data);

/**
 * Loads `{ data }` for a key. `keep` shows the previous key's data until the new one arrives,
 * which suits lists being filtered but not pages about one thing.
 */
export function useData(key, load, { keep = false } = {}) {
  const [state, setState] = useState({ key, data: cache.get(key), error: null });
  const loader = useRef(load);
  loader.current = load;
  const ticket = useRef(null);

  const reload = useCallback(async () => {
    const mine = (ticket.current = {});
    try {
      const { data } = await loader.current();
      if (ticket.current !== mine) return; // replaced by a newer request, or the page is gone
      cache.set(key, data);
      setState({ key, data, error: null });
    } catch (err) {
      if (ticket.current !== mine) return;
      setState((s) => ({ key, data: cache.get(key) ?? (keep ? s.data : undefined), error: errorText(err) }));
    }
  }, [key, keep]);

  useEffect(() => {
    reload();
    return () => {
      ticket.current = null;
    };
  }, [reload]);

  if (state.key === key) return { ...state, reload };
  return { data: cache.get(key) ?? (keep ? state.data : undefined), error: null, reload };
}
