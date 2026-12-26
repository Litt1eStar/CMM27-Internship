// What a student's pages showed last, kept in their own browser so the site opens with it while it is
// loaded again. Only these answers, and never for advisors: their lists are about other people.
// Erased together with the saved profile (savedProfile.js), so also at sign-out.
export const DATA_KEY = 'cmm-data';
const LIST = Array.isArray;
const SAVED = {
  progress: (d) => typeof d === 'object' && d !== null && typeof d.current_status === 'string',
  timeline: LIST,
  favorites: LIST,
  types: LIST,
  'companies?': LIST,
};
export const isSaved = (key) => Object.hasOwn(SAVED, key);

// The script's file name is different in every release, so a new version never reads what an older one saved.
const RELEASE = import.meta.url;

/** [[key, data]] saved for this user, or [] when there is nothing usable. */
export function readSavedData(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(DATA_KEY));
    if (saved?.userId !== userId || saved.release !== RELEASE) return [];
    return Object.entries(saved.data).filter(([key, data]) => isSaved(key) && SAVED[key](data));
  } catch {
    return [];
  }
}

/** `entries`: every [key, data] in memory. Those that aren't for saving are left out. */
export function writeSavedData(userId, entries) {
  try {
    const data = Object.fromEntries([...entries].filter(([key]) => isSaved(key)));
    localStorage.setItem(DATA_KEY, JSON.stringify({ userId, release: RELEASE, data }));
  } catch {
    // Private mode or full storage: the next visit just loads normally.
  }
}
