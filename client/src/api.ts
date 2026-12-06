import type { Sound, SoundMeta, User } from './types';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export const getMe = () => request<{ user: User | null }>('/api/me').then((r) => r.user);
export const getAdminStatus = () => request<{ isAdmin: boolean }>('/api/me/admin').then((r) => r.isAdmin);
export const getSounds = () => request<{ sounds: Sound[] }>('/api/sounds').then((r) => r.sounds);
export const createSound = (form: FormData) => request<{ sound: Sound }>('/api/sounds', { method: 'POST', body: form });
export const updateSound = (id: string, meta: SoundMeta) =>
  request<{ sound: Sound }>(`/api/sounds/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(meta),
  });
export const deleteSound = (id: string) => request<void>(`/api/sounds/${id}`, { method: 'DELETE' });
export const logout = () => request<void>('/auth/logout', { method: 'POST' });
