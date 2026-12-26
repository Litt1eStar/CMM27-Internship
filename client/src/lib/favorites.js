/**
 * Saved company IDs with instant feedback: the change shows at once and is undone if the request
 * fails. A tap while a request is running (like a quick undo) is sent as soon as that one is done.
 */
export function createFavorites({ save, remove, onChange, onError }) {
  let ids = new Set();
  const busy = new Set();
  const set = (id, on) => {
    ids = new Set(ids);
    if (on) ids.add(id);
    else ids.delete(id);
    onChange(ids);
  };
  return {
    has: (id) => ids.has(id),
    load(list) {
      // A change still being saved wins over a list that was read before it.
      const pending = [...busy].filter((id) => ids.has(id));
      ids = new Set([...list.filter((id) => !busy.has(id)), ...pending]);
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
        busy.delete(id);
      }
    },
  };
}
