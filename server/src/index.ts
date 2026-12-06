import express from 'express';
import session from 'express-session';
import fs from 'node:fs';
import path from 'node:path';
import { authRouter, getAdminStatus, requireAuth } from './auth.js';
import { categoriesRouter } from './categories.js';
import { config } from './config.js';
import { eventsRouter } from './events.js';
import { errorHandler, soundsRouter } from './sounds.js';

const app = express();
if (config.isProd) app.set('trust proxy', 1);

app.use(
  session({
    name: 'sb.sid',
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    // NOTE: the default in-memory store is fine for a single instance.
    // Swap in connect-sqlite3 / Redis if you run several instances.
    cookie: { httpOnly: true, sameSite: 'lax', secure: config.isProd, maxAge: 7 * 24 * 3600 * 1000 },
  }),
);

app.use('/auth', authRouter);
app.get('/api/me', (req, res) => res.json({ user: req.session.user ?? null }));
app.get('/api/me/admin', requireAuth, getAdminStatus);
app.use('/api/categories', categoriesRouter);
app.use('/api/sounds', soundsRouter);
app.use('/api/events', eventsRouter);
app.use(
  '/uploads',
  express.static(config.uploadDir, {
    maxAge: '1y',
    immutable: true,
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  }),
);

// In production the server also serves the built React app.
if (fs.existsSync(config.clientDist)) {
  app.use(express.static(config.clientDist));
  app.get('*', (_req, res) => res.sendFile(path.join(config.clientDist, 'index.html')));
}

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`SoundBoard API listening on http://localhost:${config.port}`);
});
