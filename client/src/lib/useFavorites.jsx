import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useToast } from '../components/Toast';
import { api } from './api';
import { errorText } from './errors';
import { createFavorites, withIds } from './favorites';
import { haptic } from './feedback';
import { flyToFavorites } from './flyToFavorites';
import { peekData, primeData } from './useData';

// null for advisors, who have no favourites.
const FavoritesContext = createContext(null);
export const useFavorites = () => useContext(FavoritesContext);

/** ids: Set of saved company IDs, or null until loaded. */
export function FavoritesProvider({ children }) {
  const toast = useToast();
  const [initial] = useState(() => peekData('favorites')?.map((c) => c.id));
  const [ids, setIds] = useState(() => (initial ? new Set(initial) : null));
  const [store] = useState(() =>
    createFavorites({
      save: api.saveFavorite,
      remove: api.removeFavorite,
      initial,
      onChange(next) {
        setIds(next);
        // The list kept for the next page, or the next visit, changes too.
        const list = peekData('favorites');
        if (list) primeData('favorites', withIds(list, next, peekData('companies?')));
      },
      onError: (err) => toast(errorText(err), { error: true }),
    })
  );
  // Pages that need the list at the same time share one request.
  const running = useRef(null);
  const load = useCallback(() => {
    running.current ??= (async () => {
      const asked = store.now();
      const { data } = await api.favorites();
      store.load(data.map((c) => c.id), asked);
      return { data: data.filter((c) => store.has(c.id)) }; // one may have been removed meanwhile
    })().finally(() => { running.current = null; });
    return running.current;
  }, [store]);

  useEffect(() => {
    load().catch(() => {}); // the favourites page shows the error and a retry
  }, [load]);

  /** `button`: the heart that was tapped, where the picture starts flying from. */
  const toggle = (id, button) => {
    haptic('tick');
    store.toggle(id);
    if (store.has(id)) {
      if (button) flyToFavorites(button);
    } else {
      toast('เอาออกจากรายการโปรดแล้ว', { action: { label: 'เลิกทำ', run: () => store.has(id) || store.toggle(id) } });
    }
  };
  /** Only the companies that are still saved, so a removed one leaves every list at once. */
  const saved = (companies) => (ids && companies ? companies.filter((c) => ids.has(c.id)) : companies);
  return <FavoritesContext.Provider value={{ ids, toggle, load, saved }}>{children}</FavoritesContext.Provider>;
}
