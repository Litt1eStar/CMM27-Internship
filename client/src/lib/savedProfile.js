// The last profile the API returned, so a returning user sees their page at once while it is checked
// again. It only decides what to draw: the API checks every request itself. Removed at sign-out.
const KEY = 'cmm-profile';

export function savedProfile(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved?.userId === userId && saved.me?.profile?.role ? saved.me : null;
  } catch {
    return null;
  }
}

export function saveProfile(userId, me) {
  try {
    if (me && !me.needsLink) localStorage.setItem(KEY, JSON.stringify({ userId, me }));
    else localStorage.removeItem(KEY);
  } catch {
    // Private mode or full storage: the next visit just loads normally.
  }
}
