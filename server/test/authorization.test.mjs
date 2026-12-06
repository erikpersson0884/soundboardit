import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';

test('sound ownership and Gamma admin permissions are enforced', async (t) => {
  const dataDir = await mkdtemp(path.join(tmpdir(), 'soundboard-auth-test-'));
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

  const { getAdminStatus, requireAuth } = await import('../src/auth.ts');
  const { soundsRouter, errorHandler } = await import('../src/sounds.ts');
  const realFetch = globalThis.fetch;
  let gammaResponse = ['admin'];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (!url.startsWith('https://gamma.example/')) return realFetch(input, init);
    assert.equal(url, 'https://gamma.example/api/client/v1/authorities/for/other');
    assert.equal(init.headers.Authorization, 'pre-shared test-key:test-token');
    if (gammaResponse === 'html') return new Response('<html>Login</html>', { headers: { 'Content-Type': 'text/html' } });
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
  app.get('/api/me/admin', requireAuth, getAdminStatus);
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
  const request = (url, user, options = {}) =>
    realFetch(base + url, { ...options, headers: { ...options.headers, ...(user ? { 'x-test-user': user } : {}) } });
  const form = new FormData();
  form.set('file', new Blob(['audio'], { type: 'audio/wav' }), 'sound.wav');
  form.set('title', 'Sound');
  form.set('category', 'SFX');
  form.set('color', '#FF5A5F');
  form.set('duration', '1');
  form.set('ownerId', 'other');
  const upload = await request('/api/sounds', 'owner', { method: 'POST', body: form });
  assert.equal(upload.status, 201);
  const { sound } = await upload.json();
  assert.equal(sound.ownerId, 'owner');
  const url = `/api/sounds/${sound.id}`;
  const edit = { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Edited', category: 'SFX', color: '#FF5A5F' }) };

  assert.equal((await request(url, null, edit)).status, 401);
  assert.equal((await request(url, null, { method: 'DELETE' })).status, 401);
  assert.equal((await request(url, 'owner', edit)).status, 200);
  assert.deepEqual(await (await request('/api/me/admin', 'other')).json(), { isAdmin: true });
  assert.equal((await request(url, 'other', edit)).status, 200);

  gammaResponse = [];
  assert.equal((await request(url, 'other', edit)).status, 403);
  assert.equal((await request(url, 'other', { method: 'DELETE' })).status, 403);
  gammaResponse = null;
  assert.equal((await request('/api/me/admin', 'other')).status, 503);
  assert.equal((await request(url, 'other', edit)).status, 503);
  assert.equal((await request(url, 'other', { method: 'DELETE' })).status, 503);
  assert.equal((await request(url, 'owner', edit)).status, 200);
  gammaResponse = 'html';
  assert.equal((await request(url, 'other', edit)).status, 503);
  gammaResponse = ['admin'];
  assert.equal((await request(url, 'other', { method: 'DELETE' })).status, 204);
  assert.equal((await request(url, 'owner', edit)).status, 404);
  const secondUpload = await request('/api/sounds', 'owner', { method: 'POST', body: form });
  const secondSound = (await secondUpload.json()).sound;
  gammaResponse = null;
  assert.equal((await request(`/api/sounds/${secondSound.id}`, 'owner', { method: 'DELETE' })).status, 204);
});
