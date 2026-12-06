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
session cookie stays on one origin.) Copy the client ID, secret and CLIENT API key ID and token.
The API key must be generated when the Gamma client is created. Create a client authority named
`admin` in Gamma and assign the users or super groups who should manage all sounds.

## 2. Configure and run

```bash
npm install
cp server/.env.example server/.env   # fill in credentials and SESSION_SECRET
npm run dev                          # http://localhost:5173
```

Node 20.11+ is required.

## How login works

`/auth/login` -> redirect to Gamma (`openid profile` scopes, state, PKCE when Gamma advertises it)
-> Gamma redirects to `/auth/callback?code=...` -> server exchanges the code for a token, reads the
userinfo endpoint, and stores the user's ID, name and available profile picture URL in the session.
Existing users need to sign out and back in to load their profile picture.
The browser never sees the client secret or tokens. Denied logins land on `/?login=denied`.
The server checks Gamma's `admin` client authority for cross-owner edits and deletes. Set
`GAMMA_ADMIN_AUTHORITY` if your authority has a different name. Owners can always manage their
own sounds; if Gamma is unavailable, admin actions fail closed. Admins can create and rename
categories from the profile menu. Deleting a category requires choosing a replacement for its
sounds. Existing categories and sound assignments are preserved when the database is upgraded.

## API

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api/me` | - | `{ user \| null }` |
| GET | `/api/me/admin` | yes | current Gamma admin status |
| GET | `/api/categories` | - | available sound categories |
| POST | `/api/categories` | admin | create a category |
| PATCH | `/api/categories/:name` | admin | rename a category and its sound assignments |
| DELETE | `/api/categories/:name` | admin | delete a category and reassign sounds to `replacement` |
| GET | `/api/sounds` | - | all pads |
| POST | `/api/sounds` | yes | multipart: `file`, `title` (<=28), `category`, `color`, `duration` |
| PATCH | `/api/sounds/:id` | owner or admin | title / category / color |
| DELETE | `/api/sounds/:id` | owner or admin | also removes the file |
| GET | `/api/events` | - | SSE; clients refetch when it fires |

## Production

```bash
npm run build
cd server && NODE_ENV=production npm start
```

Express then serves the built client too. Register the production redirect URI on Gamma
(e.g. `https://your.host/auth/callback`) and set `REDIRECT_URI` to match; put it behind HTTPS
(session cookies are `secure` in production).

### Docker

The image contains both the client and server. Build and run it with:

```bash
docker build -t soundboard .
docker volume create soundboard-data
docker run -d --name soundboard -p 8000:8000 \
  --env-file server/.env -e NODE_ENV=production -e PORT=8000 -e DATA_DIR=/data \
  -v soundboard-data:/data soundboard
```

Set `REDIRECT_URI` in `server/.env` to the public HTTPS callback URL and place the
container behind an HTTPS reverse proxy. The `/data` volume persists the SQLite database
and uploaded audio; back it up before replacing or removing the volume. The container runs
as the `node` user, so bind-mounted data directories must be writable by that user.

Pushes to `main` and manual workflow runs on `main` publish `ghcr.io/erikpersson0884/soundboardit`
with `latest` and commit-SHA tags. The image supports `linux/amd64` and `linux/arm64`;
native runners and per-architecture GitHub Actions layer caches speed up subsequent builds.

## Notes and next steps

- Trimming happens in the browser: the clip is cut and re-encoded as 16-bit WAV before upload,
  so a 15 s stereo clip is ~2.6 MB. The server enforces 5 MB, audio extensions and metadata limits.
- The in-memory session store resets on restart; swap in a persistent store for production.
- Favorites are in `localStorage`, as in the spec. Hotkeys follow display order (1-9, then Q-P).
- Not included: rate limiting, moderation of uploads.
