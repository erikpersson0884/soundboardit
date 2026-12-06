# SoundBoard

React + TypeScript (Vite) frontend, Express + TypeScript backend, SQLite for pad metadata,
audio files on disk, sign-in with [Gamma](https://gamma-docs.olillin.com/) (Chalmers IT's OAuth 2.0 / OpenID provider).

```
client/   Vite + React: pads, Web Audio engine, trim/upload modal
server/   Express: Gamma login, sounds API, uploads, SSE for live updates
```

## 1. Create a Gamma client

Follow "Creating a User Client" in the Gamma docs (https://gamma-docs.olillin.com/website/) and set the
**Redirect URI** to:

```
http://localhost:5173/auth/callback
```

(5173 is the Vite dev server, which proxies `/auth`, `/api` and `/uploads` to Express on 8000, so the
session cookie stays on one origin.) Copy the client id and secret.

## 2. Configure and run

```bash
npm install
cp server/.env.example server/.env   # fill in CLIENT_ID, CLIENT_SECRET, SESSION_SECRET
npm run dev                          # http://localhost:5173
```

Node 20.11+ is required.

## How login works

`/auth/login` -> redirect to Gamma (`openid profile` scopes, state, PKCE when Gamma advertises it)
-> Gamma redirects to `/auth/callback?code=...` -> server exchanges the code for a token, reads the
userinfo endpoint, and stores the user's ID, name and available profile picture URL in the session.
Existing users need to sign out and back in to load their profile picture.
The browser never sees the client secret or tokens. Denied logins land on `/?login=denied`.

## API

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api/me` | - | `{ user \| null }` |
| GET | `/api/sounds` | - | all pads |
| POST | `/api/sounds` | yes | multipart: `file`, `title` (<=28), `category`, `color`, `duration` |
| PATCH | `/api/sounds/:id` | owner | title / category / color |
| DELETE | `/api/sounds/:id` | owner | also removes the file |
| GET | `/api/events` | - | SSE; clients refetch when it fires |

## Production

```bash
npm run build
cd server && NODE_ENV=production npm start
```

Express then serves the built client too. Register the production redirect URI on Gamma
(e.g. `https://your.host/auth/callback`) and set `REDIRECT_URI` to match; put it behind HTTPS
(session cookies are `secure` in production).

## Notes and next steps

- Trimming happens in the browser: the clip is cut and re-encoded as 16-bit WAV before upload,
  so a 15 s stereo clip is ~2.6 MB. The server enforces 5 MB, audio extensions and metadata limits.
- The in-memory session store resets on restart; swap in a persistent store for production.
- Favorites are in `localStorage`, as in the spec. Hotkeys follow display order (1-9, then Q-P).
- Not included: rate limiting, tests, moderation of uploads.
