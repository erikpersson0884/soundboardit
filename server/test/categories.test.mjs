import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import Database from 'better-sqlite3';
import express from 'express';

test('categories migrate, enforce admin access, and reassign sounds', async (t) => {
  const dataDir = await mkdtemp(path.join(tmpdir(), 'soundboard-categories-test-'));
  Object.assign(process.env, {
    DATA_DIR: dataDir,
    CLIENT_ID: 'test-client',
    CLIENT_SECRET: 'test-secret',
    REDIRECT_URI: 'http://localhost/callback',
    SESSION_SECRET: 'test-session',
    GAMMA_URL: 'https://gamma.example',
    GAMMA_API_KEY_ID: 'test-key',
    GAMMA_API_TOKEN: 'test-token',
    GAMMA_ADMIN_AUTHORITY: 'admin',
  });
  const legacy = new Database(path.join(dataDir, 'soundboard.db'));
  legacy.exec(`
    CREATE TABLE sounds (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, color TEXT NOT NULL,
      duration REAL NOT NULL, file TEXT NOT NULL, owner_id TEXT NOT NULL, owner_name TEXT NOT NULL, created_at INTEGER NOT NULL
    );
    INSERT INTO sounds VALUES ('one', 'Sound', 'SFX', '#FF5A5F', 1, 'sound.wav', 'owner', 'Owner', 1);
    INSERT INTO sounds VALUES ('two', 'Old sound', 'Legacy', '#FF5A5F', 1, 'old.wav', 'owner', 'Owner', 2);
  `);
  legacy.close();

  const { categoriesRouter } = await import('../src/categories.ts');
  const { soundsRouter, errorHandler } = await import('../src/sounds.ts');
  const realFetch = globalThis.fetch;
  let gammaResponse = ['admin'];
  globalThis.fetch = async (input, init) => {
    if (!String(input).startsWith('https://gamma.example/')) return realFetch(input, init);
    assert.equal(init.headers.Authorization, 'pre-shared test-key:test-token');
    return new Response(JSON.stringify(gammaResponse), {
      status: gammaResponse === null ? 500 : 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  const app = express();
  app.use((req, _res, next) => {
    const id = req.get('x-test-user');
    req.session = id ? { user: { id, name: id } } : {};
    next();
  });
  app.use('/api/categories', categoriesRouter);
  app.use('/api/sounds', soundsRouter);
  app.use(errorHandler);
  const server = await new Promise((resolve) => {
    const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
  });
  t.after(async () => {
    globalThis.fetch = realFetch;
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    await rm(dataDir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (url, user, method = 'GET', body) => realFetch(base + url, {
    method,
    headers: { ...(user ? { 'x-test-user': user } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const categories = async () => (await (await request('/api/categories')).json()).categories;
  const sounds = async () => (await (await request('/api/sounds')).json()).sounds;

  assert.deepEqual(await categories(), ['Memes', 'SFX', 'Music', 'Custom', 'Legacy']);
  assert.equal((await request('/api/categories', null, 'POST', { name: 'New' })).status, 401);
  gammaResponse = [];
  assert.equal((await request('/api/categories', 'other', 'POST', { name: 'New' })).status, 403);
  assert.equal((await request('/api/categories/SFX', 'other', 'PATCH', { name: 'Noises' })).status, 403);
  assert.equal((await request('/api/categories/SFX', 'other', 'DELETE', { replacement: 'Music' })).status, 403);
  gammaResponse = null;
  assert.equal((await request('/api/categories', 'other', 'POST', { name: 'New' })).status, 503);
  gammaResponse = ['admin'];
  assert.equal((await request('/api/categories', 'other', 'POST', { name: ' Favorites ' })).status, 400);
  assert.equal((await request('/api/categories', 'other', 'POST', { name: '..' })).status, 400);
  assert.equal((await request('/api/categories', 'other', 'POST', { name: 'sfx' })).status, 409);
  assert.equal((await request('/api/categories', 'other', 'POST', { name: ' New ' })).status, 201);
  assert.equal((await request('/api/categories/SFX', 'other', 'PATCH', { name: 'Noises' })).status, 200);
  assert.equal((await sounds())[0].category, 'Noises');
  assert.equal((await request('/api/categories/Noises', 'other', 'DELETE', { replacement: 'Noises' })).status, 400);
  assert.equal((await request('/api/categories/Noises', 'other', 'DELETE', { replacement: 'Missing' })).status, 400);
  assert.equal((await request('/api/categories/Noises', 'other', 'DELETE', { replacement: 'Legacy' })).status, 200);
  assert.equal((await sounds())[0].category, 'Legacy');
  assert.equal((await request('/api/sounds/one', 'owner', 'PATCH', {
    title: 'Sound', category: 'Noises', color: '#FF5A5F',
  })).status, 400);
  assert.equal((await request('/api/categories/New', 'other', 'PATCH', { name: 'new' })).status, 200);
  assert.deepEqual(await categories(), ['Memes', 'Music', 'Custom', 'Legacy', 'new']);

  const restarted = execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e',
    "import { listCategories } from './server/src/db.ts'; console.log(JSON.stringify(listCategories()))"],
  { cwd: process.cwd(), env: process.env, encoding: 'utf8' });
  assert.deepEqual(JSON.parse(restarted), ['Memes', 'Music', 'Custom', 'Legacy', 'new']);
});
