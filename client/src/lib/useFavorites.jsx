import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useToast } from '../components/Toast';
import { api } from './api';
import { errorText } from './errors';
import { createFavorites } from './favorites';
import { haptic } from './feedback';
import { flyToFavorites } from './flyToFavorites';

// null for advisors, who have no favourites.
const FavoritesContext = createContext(null);
export const useFavorites = () => useContext(FavoritesContext);

/** ids: Set of saved company IDs, or null until loaded. */
export function FavoritesProvider({ children }) {
  const toast = useToast();
  const [ids, setIds] = useState(null);
  const [store] = useState(() =>
    createFavorites({
      save: api.saveFavorite,
      remove: api.removeFavorite,
      onChange: setIds,
      onError: (err) => toast(errorText(err), { error: true }),
    })
  );
  const load = useCallback(async () => {
    const res = await api.favorites();
    store.load(res.data.map((c) => c.id));
    return res;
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
