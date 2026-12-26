import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useToast } from '../components/Toast';
import { api } from './api';
import { errorText } from './errors';
import { createFavorites } from './favorites';
import { haptic } from './feedback';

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

  const toggle = (id) => {
    haptic('tick');
    store.toggle(id);
  };
  return <FavoritesContext.Provider value={{ ids, toggle, load }}>{children}</FavoritesContext.Provider>;
}
