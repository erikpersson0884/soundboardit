<p align="center">
  <img src="./client/src/assets/favicon.svg" alt="SoundboardIT icon" width="100" height="100" />
</p>

<h1 align="center">SoundboardIT</h1>

<p align="center">
  A self-hosted soundboard with shared sounds, Gamma sign-in and live updates.
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#configuration">Configuration</a> ·
  <a href="#deployment">Docker</a> ·
  <a href="#api">API</a> ·
  <a href="#testing">Testing</a>
</p>

<div align="center">

[![Last Commit][last-commit-shield]][last-commit-url]
[![Repo Size][repo-size-shield]][repo-size-url]
[![Build Status][build-shield]][build-url]
[![Author][author-shield]][author-url]

![TypeScript][typescript-shield]
![React][react-shield]
![Node.js][node-shield]
![SQLite][sqlite-shield]
![Docker][docker-shield]

</div>

# Index

1. [About the project](#about-the-project)
1. [Features](#features)
1. [Built with](#built-with)
1. [Getting started](#getting-started)
1. [Configuration](#configuration)
1. [Scripts](#scripts)
1. [Testing](#testing)
1. [Deployment](#deployment)
1. [API](#api)
1. [Troubleshooting](#troubleshooting)
1. [Contributing](#contributing)
1. [Authors](#authors)

# About the project

SoundboardIT is a web soundboard for playing and sharing short audio clips. The React client
plays audio in the browser, while the Express server stores sound metadata in SQLite and audio
files on disk. Gamma provides sign-in and administrator permissions.

## Features

- Play sounds from pads or keyboard shortcuts, with a master volume and Stop All control
- Choose overlapping or one-at-a-time playback
- Search, filter by category and save favorites in the browser
- Sign in with Gamma to upload, trim, edit and delete your own sounds
- Let Gamma admins manage any sound and create, rename or delete categories
- Reassign sounds when deleting a category
- Refresh sound and category lists across open tabs using server-sent events
- Run locally or deploy as a Docker image for `linux/amd64` and `linux/arm64`

## Built with

- TypeScript, React and Vite
- Node.js, Express and the Web Audio API
- SQLite and Gamma OpenID Connect
- Docker and GitHub Actions

# Getting started

## Prerequisites

- Node.js 20.11 or newer and npm
- A Gamma account and a Gamma client with a CLIENT API key
- Docker, if deploying the container

## Create a Gamma client

Follow Gamma's [Creating a User Client](https://gamma-docs.olillin.com/website/#creating-a-user-client)
instructions. Enable **Generate api key** when creating the client, and set the development
redirect URI to:

```text
http://localhost:5173/auth/callback
```

Copy the client ID, client secret, API key ID and API token to your local configuration.
The key ID is the part before the colon in Gamma's `pre-shared` authorization example; the
token is the part after it. The API key is separate from the OAuth client secret.

Create a Gamma client authority named `admin` and add the users or super groups that should
manage all sounds and categories. A different authority name can be configured below.

## Installation

```sh
git clone https://github.com/erikpersson0884/soundboardit.git
cd soundboardit
npm ci
cp server/.env.example server/.env
```

Fill in the required values in `server/.env`, then start the development servers:

```sh
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies `/auth`, `/api` and
`/uploads` to the Express server on port 8000, keeping the session on the same origin.

# Configuration

Set these variables in `server/.env` or in the server's environment. Keep secrets out of Git.

| Variable | Default | Description |
|---|---|---|
| `CLIENT_ID` | required | Gamma OAuth client ID |
| `CLIENT_SECRET` | required | Gamma OAuth client secret |
| `GAMMA_API_KEY_ID` | required | Gamma CLIENT API key ID |
| `GAMMA_API_TOKEN` | required | Gamma CLIENT API token |
| `REDIRECT_URI` | required | Callback URI registered with Gamma |
| `SESSION_SECRET` | required | Long random secret used to sign sessions |
| `GAMMA_ADMIN_AUTHORITY` | `admin` | Gamma client authority allowed to manage all sounds and categories |
| `GAMMA_URL` | `https://auth.chalmers.it` | Gamma server URL |
| `PORT` | `8000` | Express listening port |
| `DATA_DIR` | `server/data` | Directory for the SQLite database and uploaded audio (`/data` in Docker) |
| `NODE_ENV` | unset | Set to `production` for the production server and secure session cookies |

Generate a session secret with `openssl rand -hex 32`. Never share or commit your client
secret, API token or session secret.

## Sign-in and permissions

The server requests Gamma's `openid profile` scopes, exchanges the authorization code and
stores the user's ID, name and available profile picture URL in the session. Client secrets
and tokens are not sent to the browser. Users with an older session may need to sign out and
back in to load their profile picture.

Owners can edit and delete their own sounds. The server checks Gamma's configured admin
authority for cross-owner changes and category management. If Gamma is unavailable, admin
actions fail closed; owners can still manage their own sounds.

# Scripts

Run these commands from the repository root:

| Command | What it does |
|---|---|
| `npm run dev` | Start the client and server for development |
| `npm run build` | Build and type-check the client and server |
| `npm run build -w client` | Build and type-check the client |
| `npm run start -w server` | Start the built server in production mode |
| `node --import tsx --test server/test/authorization.test.mjs server/test/categories.test.mjs` | Run the server authorization and category tests |
| `docker build -t soundboard .` | Build the application image |

# Testing

The server tests exercise sound ownership, Gamma admin authorization, category migration,
renaming and reassignment. They use a temporary database and mock Gamma responses; no Gamma
credentials are needed.

```sh
node --import tsx --test server/test/authorization.test.mjs server/test/categories.test.mjs
```

The Docker build also runs these tests.

# Deployment

## Node.js

```sh
npm run build
npm run start -w server
```

Express serves the built client as well as the API. Register the production callback URI with
Gamma, set `REDIRECT_URI` to match and use an HTTPS reverse proxy. Production session cookies
are marked `secure`.

## Docker

The Compose setup builds an image containing both the client and server and persists the
database and uploaded audio in a named volume. Create the server environment file and fill
in the required Gamma credentials and session secret:

```sh
cp server/.env.example server/.env
# Edit server/.env and set REDIRECT_URI to your public HTTPS callback URL.
docker compose up --build -d
```

The app is available on `127.0.0.1:8000`, ready to be placed behind an HTTPS reverse proxy.
The port is bound to host loopback; set `HOST_PORT` to change the host port. Update
`REDIRECT_URI` in `server/.env` to match the callback URI registered with Gamma.

Use `docker compose logs -f` to view logs and `docker compose down` to stop the app. The
`soundboard-data` volume persists the SQLite database and uploads; back it up before removing
the volume. The default in-memory session store resets on restart; use a persistent session
store if deploying multiple instances.

## Published images

Pushes to `main` and manual workflow runs on `main` build both architectures on native
runners and publish `ghcr.io/erikpersson0884/soundboardit` with `latest` and commit-SHA
tags. GitHub Actions caches image layers separately for each architecture.

# API

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/api/me` | - | Current user or `null` |
| GET | `/api/me/admin` | signed in | Current Gamma admin status |
| GET | `/api/categories` | - | Available categories |
| POST | `/api/categories` | admin | Create a category |
| PATCH | `/api/categories/:name` | admin | Rename a category and its sound assignments |
| DELETE | `/api/categories/:name` | admin | Delete a category and reassign sounds to `replacement` |
| GET | `/api/sounds` | - | All sounds |
| POST | `/api/sounds` | signed in | Multipart upload: `file`, `title`, `category`, `color`, `duration` |
| PATCH | `/api/sounds/:id` | owner or admin | Update title, category or color |
| DELETE | `/api/sounds/:id` | owner or admin | Delete the sound and its file |
| GET | `/api/events` | - | Server-sent change events |

Audio is trimmed in the browser and encoded as 16-bit WAV. The server accepts `.mp3`, `.wav`
and `.ogg` files up to 5 MB; the client recommends clips of up to 15 seconds.

# Troubleshooting

| Problem | What to try |
|---|---|
| Gamma sign-in fails | Check the registered redirect URI, requested scopes, client ID and client secret |
| Admin controls are missing | Check the Gamma CLIENT API key and the configured client authority |
| Profile picture is missing | Sign out and back in; initials are shown if the picture cannot be loaded |
| Upload is rejected | Check the file format and 5 MB size limit |
| Docker cannot write data | Check that the volume or bind mount is writable by the container's `node` user |
| Changes disappear after restart | Persist and back up `/data`; sessions use an in-memory store by default |

# Contributing

1. Fork the repository and create a branch.
2. Make your changes and run the build and relevant tests.
3. Push your branch and open a pull request.

# Authors

<p align="center">
  <img src="https://github.com/erikpersson0884.png?size=100" alt="Erik Persson" width="100" height="100" />
  <br />
  <strong><a href="https://github.com/erikpersson0884">Erik Persson</a></strong><br />
  Creator &amp; Maintainer
</p>

[last-commit-shield]: https://img.shields.io/github/last-commit/erikpersson0884/soundboardit/main?style=for-the-badge
[last-commit-url]: https://github.com/erikpersson0884/soundboardit/commits/main
[repo-size-shield]: https://img.shields.io/github/repo-size/erikpersson0884/soundboardit?style=for-the-badge
[repo-size-url]: https://github.com/erikpersson0884/soundboardit
[build-shield]: https://img.shields.io/github/actions/workflow/status/erikpersson0884/soundboardit/docker.yml?branch=main&style=for-the-badge
[build-url]: https://github.com/erikpersson0884/soundboardit/actions/workflows/docker.yml
[author-shield]: https://img.shields.io/badge/Author-Erik-purple?style=for-the-badge
[author-url]: https://github.com/erikpersson0884
[typescript-shield]: https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white&style=for-the-badge
[react-shield]: https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB&style=for-the-badge
[node-shield]: https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white&style=for-the-badge
[sqlite-shield]: https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white&style=for-the-badge
[docker-shield]: https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white&style=for-the-badge
