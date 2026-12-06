import { useCallback, useState } from 'react';

const KEY = 'soundboard:favorites';

function read(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

/** Favorites live in localStorage, so guests can use them too. */
export function useFavorites() {
  const [favorites, setFavorites] = useState<Set<string>>(read);

  const toggle = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      try {
        localStorage.setItem(KEY, JSON.stringify([...next]));
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);

  return { favorites, toggle };
}
