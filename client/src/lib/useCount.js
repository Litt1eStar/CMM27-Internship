import { useEffect, useState } from 'react';

/** Number of results for filters still being chosen, or null while unknown. `key` identifies them. */
export function useCount(key, load) {
  const [result, setResult] = useState({ key: null, n: null });
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      load()
        .then((r) => live && setResult({ key, n: r.data.length }))
        .catch(() => {}); // the button falls back to a plain label
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [key]);
  return result.key === key ? result.n : null;
}
