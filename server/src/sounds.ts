import { Router, json, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { isAdmin, requireAuth } from './auth.js';
import { config } from './config.js';
import { deleteSound, getRow, insertSound, listSounds, updateSound } from './db.js';
import { broadcastChange } from './events.js';

const CATEGORIES = ['Memes', 'SFX', 'Music', 'Custom'] as const;
const COLORS = ['#FF5A5F', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'] as const;
const ALLOWED_EXT = new Set(['.mp3', '.wav', '.ogg']);
const MAX_BYTES = 5 * 1024 * 1024;

const metaSchema = z.object({
  title: z.string().trim().min(1, 'Give the sound a title').max(28, 'Title can be at most 28 characters'),
  category: z.enum(CATEGORIES),
  color: z.enum(COLORS),
});
const createSchema = metaSchema.extend({
  duration: z.coerce.number().min(0.05).max(60),
});

const upload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ok = ALLOWED_EXT.has(path.extname(file.originalname).toLowerCase()) && file.mimetype.startsWith('audio/');
    if (ok) return cb(null, true);
    cb(Object.assign(new Error('Only .mp3, .wav and .ogg files are allowed.'), { status: 400 }));
  },
});

const removeFile = (file: string) => fs.promises.rm(path.join(config.uploadDir, file), { force: true });

export const soundsRouter = Router();
soundsRouter.use(json());

soundsRouter.get('/', (_req, res) => {
  res.json({ sounds: listSounds() });
});

soundsRouter.post('/', requireAuth, upload.single('file'), (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'Attach an audio file.' });
    return;
  }
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    void removeFile(file.filename);
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid sound details.' });
    return;
  }
  const user = req.session.user!;
  const sound = insertSound({
    id: randomUUID(),
    ...parsed.data,
    file: file.filename,
    ownerId: user.id,
    ownerName: user.name,
  });
  broadcastChange();
  res.status(201).json({ sound });
});

async function canManageSound(ownerId: string, userId: string): Promise<boolean> {
  return ownerId === userId || (await isAdmin(userId));
}

soundsRouter.patch('/:id', requireAuth, async (req, res) => {
  const row = getRow(req.params.id);
  if (!row) return void res.status(404).json({ error: 'Sound not found.' });
  try {
    if (!(await canManageSound(row.owner_id, req.session.user!.id))) {
      return void res.status(403).json({ error: 'Only the owner or an admin can edit this sound.' });
    }
  } catch (err) {
    console.error('Could not check Gamma authorities:', err);
    return void res.status(503).json({ error: 'Could not check admin permissions. Please try again later.' });
  }
  if (!getRow(row.id)) return void res.status(404).json({ error: 'Sound not found.' });

  const parsed = metaSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid sound details.' });

  const sound = updateSound(row.id, parsed.data);
  broadcastChange();
  res.json({ sound });
});

soundsRouter.delete('/:id', requireAuth, async (req, res) => {
  const row = getRow(req.params.id);
  if (!row) return void res.status(404).json({ error: 'Sound not found.' });
  try {
    if (!(await canManageSound(row.owner_id, req.session.user!.id))) {
      return void res.status(403).json({ error: 'Only the owner or an admin can delete this sound.' });
    }
  } catch (err) {
    console.error('Could not check Gamma authorities:', err);
    return void res.status(503).json({ error: 'Could not check admin permissions. Please try again later.' });
  }
  if (!getRow(row.id)) return void res.status(404).json({ error: 'Sound not found.' });

  deleteSound(row.id);
  await removeFile(row.file);
  broadcastChange();
  res.status(204).end();
});

// Turns multer / validation errors into JSON responses.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof multer.MulterError) {
    const tooBig = err.code === 'LIMIT_FILE_SIZE';
    res.status(tooBig ? 413 : 400).json({ error: tooBig ? 'File is larger than 5 MB.' : err.message });
    return;
  }
  const status = (err as { status?: number }).status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong.' : (err as Error).message });
}
