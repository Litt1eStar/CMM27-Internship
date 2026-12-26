/**
 * Saved company IDs with instant feedback: the change shows at once and is undone if the request
 * fails. Taps on the same company while a request is running are ignored.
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
    load(list) {
      // A change still being saved wins over a list that was read before it.
      const pending = [...busy].filter((id) => ids.has(id));
      ids = new Set([...list.filter((id) => !busy.has(id)), ...pending]);
      onChange(ids);
    },
    async toggle(id) {
      if (busy.has(id)) return;
      const on = !ids.has(id);
      busy.add(id);
      set(id, on);
      try {
        await (on ? save(id) : remove(id));
      } catch (err) {
        set(id, !on);
        onError(err);
      } finally {
        busy.delete(id);
      }
    },
  };
}
