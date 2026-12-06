import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../api';
import type { Sound } from '../types';

/** Loads the sound list and refetches whenever the server announces a change (SSE). */
export function useSounds() {
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const reloadVersion = useRef(0);

  const reload = useCallback(async () => {
    const version = ++reloadVersion.current;
    const [soundResult, categoryResult] = await Promise.allSettled([api.getSounds(), api.getCategories()]);
    if (version !== reloadVersion.current) return;
    if (soundResult.status === 'fulfilled') {
      setSounds(soundResult.value);
      setError(null);
    } else {
      setError(soundResult.reason instanceof Error ? soundResult.reason.message : 'Could not load sounds.');
    }
    if (categoryResult.status === 'fulfilled') {
      setCategories(categoryResult.value);
      setCategoriesLoaded(true);
      setCategoriesError(null);
    } else {
      setCategoriesError(categoryResult.reason instanceof Error ? categoryResult.reason.message : 'Could not load categories.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
    const events = new EventSource('/api/events');
    events.onmessage = () => void reload();
    events.onopen = () => void reload(); // catch up after a reconnect
    return () => events.close();
  }, [reload]);

  return { sounds, categories, categoriesLoaded, loading, error, categoriesError, reload };
}
