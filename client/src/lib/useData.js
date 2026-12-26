import { useCallback, useEffect, useRef, useState } from 'react';
import { errorText } from './errors';
import { isSaved, readSavedData, writeSavedData } from './savedData';
import { savedProfile } from './savedProfile';

// Last answer per key, so going back shows the page at once (and at the same scroll position)
// while it refreshes. Cleared when the user signs out.
const cache = new Map();
const early = new Map(); // requests started by prefetchData that are still running
let visit = {}; // replaced when the data is cleared, so answers still on their way are dropped
let student = null; // whose data is saved in this browser
let timer = null;

function save() {
  clearTimeout(timer);
  timer = null;
  // Signed out in another tab: its data must not come back.
  if (student && savedProfile(student)) writeSavedData(student, cache);
}

function store(key, data) {
  cache.set(key, data);
  if (student && isSaved(key)) timer ??= setTimeout(save, 400);
}
// Leaving the page within that time.
globalThis.window?.addEventListener('pagehide', () => timer && save());

/** Forgets everything in memory. What is saved in the browser is removed with the profile (savedProfile.js). */
export function clearData() {
  clearTimeout(timer);
  timer = null;
  student = null;
  visit = {};
  early.clear();
  cache.clear();
}

/** Call once a student is known: starts with what their last visit saved, and saves from now on. */
export function openSavedData(userId) {
  if (student === userId) return;
  student = userId;
  for (const [key, data] of readSavedData(userId)) if (!cache.has(key)) cache.set(key, data);
}

/** Shows `data` at once when `key` is opened next. It is still refreshed. */
export const primeData = store;

/** The last answer for a key, or undefined. */
export const peekData = (key) => cache.get(key);

/** Loads a key that is probably needed next. Opening it joins the request, or shows its answer at once. */
export function prefetchData(key, load) {
  if (cache.has(key) || early.has(key)) return;
  const mine = visit;
  const request = load();
  early.set(key, request);
  request
    .then(({ data }) => mine === visit && store(key, data), () => {}) // opening the page tries again and shows the error
    .finally(() => early.get(key) === request && early.delete(key));
}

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

  const run = useCallback(async (join) => {
    const mine = (ticket.current = {});
    const now = visit;
    // Trying again after a failure: back to the loading placeholder.
    setState((s) => (s.key === key && s.error && s.data === undefined ? { ...s, error: null } : s));
    try {
      const { data } = await ((join && early.get(key)) || loader.current());
      if (ticket.current !== mine || now !== visit) return; // replaced by a newer request, or the page is gone
      store(key, data);
      setState({ key, data, error: null });
    } catch (err) {
      if (ticket.current !== mine || now !== visit) return;
      setState({ key, data: cache.get(key), error: errorText(err) });
    }
  }, [key]);
  const reload = useCallback(() => run(false), [run]);

  useEffect(() => {
    run(true);
    return () => {
      ticket.current = null;
    };
  }, [run]);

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
