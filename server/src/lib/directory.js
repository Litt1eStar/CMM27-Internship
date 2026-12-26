import { supabase } from './supabase.js';
import { unwrap } from './errors.js';
import { withPositions } from './reviews.js';

// Every company with its ratings and positions, by name. Everyone reads the same list, so it is kept
// in memory. Changes made through this API clear it at once; changes made elsewhere (the survey
// import, the SQL editor) show within a minute.
const KEEP_MS = 60_000;

/** load() => list. Failures are never remembered. */
export function createDirectory(load, { keepMs = KEEP_MS, now = Date.now } = {}) {
  let entry = null; // { until, result }

  return {
    /**
     * The list as it is in memory, so it must not be changed, and it has the notes some viewers may
     * not see: pass what is sent through forViewer().
     */
    all() {
      if (entry && entry.until > now()) return entry.result;
      // Keep the promise, so requests that arrive together share one read.
      const mine = { until: now() + keepMs, result: load() };
      entry = mine;
      mine.result.catch(() => {
        if (entry === mine) entry = null;
      });
      return mine.result;
    },
    /** Call after every change to a company or a review. A read that has already started isn't kept either. */
    clear() {
      entry = null;
    },
  };
}

export const directory = createDirectory(async () =>
  withPositions(unwrap(await supabase.from('company_directory').select('*').order('name')))
);
