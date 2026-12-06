import { useCallback, useEffect, useState } from 'react';
import * as api from '../api';
import type { User } from '../types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authorityError, setAuthorityError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getMe()
      .then((currentUser) => {
        setUser(currentUser);
        if (currentUser) {
          void api.getAdminStatus().then(setIsAdmin).catch((err: unknown) => {
            setAuthorityError(err instanceof Error ? err.message : 'Could not check admin permissions.');
          });
        }
      })
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  // Full-page navigation: the server redirects to Gamma and back.
  const login = useCallback(() => window.location.assign('/auth/login'), []);
  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setIsAdmin(false);
    setAuthorityError(null);
  }, []);

  return { user, ready, isAdmin, authorityError, login, logout };
}
