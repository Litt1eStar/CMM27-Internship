/**
 * Saved company IDs with instant feedback: the change shows at once and is undone if the request
 * fails. A tap while a request is running (like a quick undo) is sent as soon as that one is done.
 * `initial`: what the last visit saw, until the list has loaded.
 */
export function createFavorites({ initial = [], save, remove, onChange, onError }) {
  let ids = new Set(initial);
  const busy = new Set();
  let clock = 0;
  const changedAt = new Map(); // id -> clock when its last change was finished
  const set = (id, on) => {
    ids = new Set(ids);
    if (on) ids.add(id);
    else ids.delete(id);
    onChange(ids);
  };
  return {
    has: (id) => ids.has(id),
    /** Take this before asking for the list, and pass it to load(). */
    now: () => clock,
    load(list, asked = clock) {
      // A change that is still being saved, or was made after the list was asked for, wins over the list.
      const newer = (id) => busy.has(id) || changedAt.get(id) > asked;
      const kept = [...ids].filter(newer);
      ids = new Set([...list.filter((id) => !newer(id)), ...kept]);
      onChange(ids);
    },
    async toggle(id) {
      let saved = ids.has(id); // what the server has
      set(id, !saved);
      if (busy.has(id)) return; // the loop below picks it up
      busy.add(id);
      try {
        while (ids.has(id) !== saved) {
          const want = ids.has(id);
          await (want ? save(id) : remove(id));
          saved = want;
        }
      } catch (err) {
        set(id, saved);
        onError(err);
      } finally {
        changedAt.set(id, ++clock);
        busy.delete(id);
      }
    },
  };
}

/** The saved companies' list after a change: without the removed ones, with new ones first as the API does. */
export function withIds(list, ids, companies = []) {
  const known = new Set(list.map((c) => c.id));
  return [...companies.filter((c) => ids.has(c.id) && !known.has(c.id)), ...list.filter((c) => ids.has(c.id))];
}
