# AniSphere

AniSphere is an anime watchlist tracker with a small social community, built as a portfolio project.

## Live demo

- https://anisphere.khukoroshi.id
- Backup address: https://anisphere-tracker.vercel.app

The backend sleeps when idle, so the first request can be slow.

## Features

### Screenshots

![Home page](docs/screenshots/home.png)
![Anime detail page](docs/screenshots/anime-details.png)
![Profile page](docs/screenshots/profile.png)
![MyList page](docs/screenshots/my-list-anime.png)

- Browse and search the anime catalog, with category filters
- Personal anime list with status, episode progress, score, tier, notes, and rewatch count
- Favorite anime (up to 10) and favorite characters (up to 20)
- Anime detail pages with characters, trailer, and related anime, manga, and light novels
- User profiles with statistics, accent colors, and a private profile option
- Avatar and banner uploads
- Follow other users and search for them
- Community feed with posts, likes, comments, and one level of replies
- Light, dark, and system themes

## Architecture

```text
Browser
   |
   v
Vercel: React app
   |  /api/* (rewrite, so cookies and CSRF use one address)
   v
Railway: Express API (modular monolith)
   |--> TiDB Cloud (MySQL-compatible, TLS)
   |--> AniList API (anime data)
   |--> Cloudinary (profile images)
```

A modular monolith is a single application split into separate feature modules.

## Quick start

Prerequisites:

- Git
- Node.js 24.x for the backend and 22.x for the frontend (as declared in each `package.json`)
- pnpm
- MySQL 8.0

```sh
git clone https://github.com/khukoroshi/AniSphere.git
cd AniSphere
```

Then follow these in order, each in its own terminal:

1. [Backend setup](backend/README.md#getting-started)
2. [Frontend setup](frontend/README.md#getting-started)

## Repository layout

```text
.
├── backend/
│   ├── src/        # API source code
│   └── tests/      # API tests
├── frontend/
│   └── src/        # React source code
└── docs/           # Project documents
```

## Documentation

The project documents are written in Indonesian.

- [API contract](docs/API.md)
- [Design guide](docs/DESIGN.md)
- [Progress and decisions](docs/PROGRESS.md)

## Roadmap

These are planned and **not available yet**:

- Email verification and a welcome email
- Sign in with Google

## Deployment

| Part     | Service                                                     |
| -------- | ----------------------------------------------------------- |
| Frontend | Vercel                                                      |
| Backend  | Railway (free plan, auto-sleep, health check `/api/health`) |
| Database | TiDB Cloud Starter                                          |
| Images   | Cloudinary                                                  |
| Domain   | Citrahost                                                   |

The `main` branch is the online version. Daily work happens on `dev`.

## Known limitations

- The server sleeps when idle, so the first request can be slow.
- Per-IP rate limits are not counted reliably behind the hosting proxies. The per-email login limit still works. A fix is planned.
- Rate limit counters are kept in memory.
- Logging out clears the cookies but does not revoke an already issued token before it expires.
- Manga and light novels have no detail pages yet.
- The frontend has no automated tests.

## Data and credits

Anime and character data come from [AniList](https://anilist.co). This project is not affiliated with AniList.

## License

[MIT](LICENSE)
