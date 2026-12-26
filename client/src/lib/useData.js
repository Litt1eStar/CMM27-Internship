import { useCallback, useEffect, useRef, useState } from 'react';
import { errorText } from './errors';

// Last answer per key, so going back shows the page at once (and at the same scroll position)
// while it refreshes. Cleared when the user signs out.
const cache = new Map();
export const clearData = () => cache.clear();

/** Shows `data` at once when `key` is opened next. It is still refreshed. */
export const primeData = (key, data) => cache.set(key, data);

/**
 * Loads `{ data }` for a key. `keep` shows the previous key's data until the new one arrives, which
 * suits lists being filtered but not pages about one thing. `stale` is true during that time.
 * A key that fails to load has no data: the previous key's would look like its answer.
 */
export function useData(key, load, { keep = false } = {}) {
  const [state, setState] = useState({ key, data: cache.get(key), error: null });
  const loader = useRef(load);
  loader.current = load;
  const ticket = useRef(null);

  const reload = useCallback(async () => {
    const mine = (ticket.current = {});
    // Trying again after a failure: back to the loading placeholder.
    setState((s) => (s.key === key && s.error && s.data === undefined ? { ...s, error: null } : s));
    try {
      const { data } = await loader.current();
      if (ticket.current !== mine) return; // replaced by a newer request, or the page is gone
      cache.set(key, data);
      setState({ key, data, error: null });
    } catch (err) {
      if (ticket.current !== mine) return;
      setState({ key, data: cache.get(key), error: errorText(err) });
    }
  }, [key]);

  useEffect(() => {
    reload();
    return () => {
      ticket.current = null;
    };
  }, [reload]);

  // Something failed and the connection is back: load it without being asked.
  const failed = state.key === key && Boolean(state.error);
  useEffect(() => {
    if (!failed) return undefined;
    window.addEventListener('online', reload);
    return () => window.removeEventListener('online', reload);
  }, [failed, reload]);

  if (state.key === key) return { ...state, stale: false, reload };
  if (cache.has(key)) return { data: cache.get(key), error: null, stale: false, reload };
  const data = keep ? state.data : undefined;
  return { data, error: null, stale: data !== undefined, reload };
}
