import { useCallback, useEffect, useState } from 'react';
import * as api from '../api';
import type { User } from '../types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api
      .getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  // Full-page navigation: the server redirects to Gamma and back.
  const login = useCallback(() => window.location.assign('/auth/login'), []);
  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
  }, []);

  return { user, ready, login, logout };
}
