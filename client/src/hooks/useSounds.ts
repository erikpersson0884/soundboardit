import { useCallback, useEffect, useState } from 'react';
import * as api from '../api';
import type { Sound } from '../types';

/** Loads the sound list and refetches whenever the server announces a change (SSE). */
export function useSounds() {
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setSounds(await api.getSounds());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load sounds.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    const events = new EventSource('/api/events');
    events.onmessage = () => void reload();
    events.onopen = () => void reload(); // catch up after a reconnect
    return () => events.close();
  }, [reload]);

  return { sounds, loading, error, reload };
}
