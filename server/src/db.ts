import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

fs.mkdirSync(config.uploadDir, { recursive: true });

const db = new Database(path.join(config.dataDir, 'soundboard.db'));
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS sounds (
    id         TEXT PRIMARY KEY,
    title      TEXT NOT NULL,
    category   TEXT NOT NULL,
    color      TEXT NOT NULL,
    duration   REAL NOT NULL,
    file       TEXT NOT NULL,
    owner_id   TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )
`);

interface Row {
  id: string;
  title: string;
  category: string;
  color: string;
  duration: number;
  file: string;
  owner_id: string;
  owner_name: string;
  created_at: number;
}

export interface Sound {
  id: string;
  title: string;
  category: string;
  color: string;
  duration: number;
  audioUrl: string;
  ownerId: string;
  ownerName: string;
  createdAt: number;
}

const toSound = (r: Row): Sound => ({
  id: r.id,
  title: r.title,
  category: r.category,
  color: r.color,
  duration: r.duration,
  audioUrl: `/uploads/${r.file}`,
  ownerId: r.owner_id,
  ownerName: r.owner_name,
  createdAt: r.created_at,
});

export const listSounds = (): Sound[] =>
  (db.prepare('SELECT * FROM sounds ORDER BY created_at ASC').all() as Row[]).map(toSound);

export const getRow = (id: string): Row | undefined =>
  db.prepare('SELECT * FROM sounds WHERE id = ?').get(id) as Row | undefined;

export const getSound = (id: string): Sound | undefined => {
  const row = getRow(id);
  return row && toSound(row);
};

export function insertSound(s: {
  id: string;
  title: string;
  category: string;
  color: string;
  duration: number;
  file: string;
  ownerId: string;
  ownerName: string;
}): Sound {
  db.prepare(
    `INSERT INTO sounds (id, title, category, color, duration, file, owner_id, owner_name, created_at)
     VALUES (@id, @title, @category, @color, @duration, @file, @ownerId, @ownerName, @createdAt)`,
  ).run({ ...s, createdAt: Date.now() });
  return getSound(s.id)!;
}

export function updateSound(id: string, p: { title: string; category: string; color: string }): Sound {
  db.prepare('UPDATE sounds SET title = ?, category = ?, color = ? WHERE id = ?').run(
    p.title,
    p.category,
    p.color,
    id,
  );
  return getSound(id)!;
}

export const deleteSound = (id: string): void => {
  db.prepare('DELETE FROM sounds WHERE id = ?').run(id);
};
