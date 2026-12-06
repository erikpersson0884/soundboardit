import { Router, json } from 'express';
import { z } from 'zod';
import { requireAdmin, requireAuth } from './auth.js';
import { createCategory, deleteCategory, findCategoryName, hasCategory, listCategories, renameCategory } from './db.js';
import { broadcastChange } from './events.js';

const nameSchema = z.string().trim().min(1, 'Enter a category name.').max(32, 'Category names can be at most 32 characters.')
  .refine((name) => !['all', 'favorites', '.', '..'].includes(name.toLowerCase()), 'That name is reserved.');
const categorySchema = z.object({ name: nameSchema });
const replacementSchema = z.object({ replacement: z.string() });

export const categoriesRouter = Router();
categoriesRouter.use(json());
categoriesRouter.get('/', (_req, res) => res.json({ categories: listCategories() }));
categoriesRouter.use(requireAuth, requireAdmin);

categoriesRouter.post('/', (req, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid category.' });
  if (findCategoryName(parsed.data.name)) return void res.status(409).json({ error: 'That category already exists.' });
  createCategory(parsed.data.name);
  broadcastChange();
  res.status(201).json({ categories: listCategories() });
});

categoriesRouter.patch('/:name', (req, res) => {
  if (!hasCategory(req.params.name)) return void res.status(404).json({ error: 'Category not found.' });
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid category.' });
  const existing = findCategoryName(parsed.data.name);
  if (existing && existing !== req.params.name) {
    return void res.status(409).json({ error: 'That category already exists.' });
  }
  renameCategory(req.params.name, parsed.data.name);
  broadcastChange();
  res.json({ categories: listCategories() });
});

categoriesRouter.delete('/:name', (req, res) => {
  if (!hasCategory(req.params.name)) return void res.status(404).json({ error: 'Category not found.' });
  const parsed = replacementSchema.safeParse(req.body);
  if (!parsed.success || parsed.data.replacement === req.params.name || !hasCategory(parsed.data.replacement)) {
    return void res.status(400).json({ error: 'Choose a different existing category for affected sounds.' });
  }
  deleteCategory(req.params.name, parsed.data.replacement);
  broadcastChange();
  res.json({ categories: listCategories() });
});
