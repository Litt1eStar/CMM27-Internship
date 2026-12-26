// The last profile the API returned, so a returning user sees their page at once while it is checked
// again. It only decides what to draw: the API checks every request itself. Removed at sign-out.
import { DATA_KEY } from './savedData';

export const PROFILE_KEY = 'cmm-profile';

export function savedProfile(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
    return saved?.userId === userId && saved.me?.profile?.role ? saved.me : null;
  } catch {
    return null;
  }
}

/** Without a linked profile it is removed. The saved pages (savedData.js) are only kept beside the student's profile they belong to. */
export function saveProfile(userId, me) {
  try {
    if (me?.profile?.role !== 'STUDENT' || savedProfile(userId)?.profile.id !== me.profile.id) localStorage.removeItem(DATA_KEY);
    if (me && !me.needsLink) localStorage.setItem(PROFILE_KEY, JSON.stringify({ userId, me }));
    else localStorage.removeItem(PROFILE_KEY);
  } catch {
    // Private mode or full storage: the next visit just loads normally.
  }
}
