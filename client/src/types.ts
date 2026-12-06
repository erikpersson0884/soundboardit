export const CATEGORIES = ['Memes', 'SFX', 'Music', 'Custom'] as const;
export type Category = (typeof CATEGORIES)[number];

export const COLORS = [
  { name: 'Coral Red', value: '#FF5A5F' },
  { name: 'Electric Blue', value: '#3B82F6' },
  { name: 'Emerald Mint', value: '#10B981' },
  { name: 'Warm Amber', value: '#F59E0B' },
  { name: 'Neon Purple', value: '#8B5CF6' },
] as const;

export interface Sound {
  id: string;
  title: string;
  category: Category;
  color: string;
  duration: number;
  audioUrl: string;
  ownerId: string;
  ownerName: string;
  createdAt: number;
}

export interface User {
  id: string;
  name: string;
  picture?: string;
}

export interface SoundMeta {
  title: string;
  category: Category;
  color: string;
}

export const MAX_TITLE = 28;
export const MAX_CLIP_SECONDS = 15;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const HOTKEYS = '123456789QWERTYUIOP'.split('');

export const formatDuration = (s: number): string => {
  const total = Math.max(1, Math.round(s));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

export const formatClock = (s: number): string => {
  const tenths = Math.round(s * 10);
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, '0')}.${tenths % 10}`;
};
