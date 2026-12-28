# AniSphere Frontend

Web interface for AniSphere. See the [project overview](../README.md).

## Stack

- React 19 with React Compiler
- Vite 8
- Tailwind CSS 4
- React Router 7
- Axios
- DOMPurify
- lucide-react icons

## Source structure

```text
src/
├── assets/       # Global styles
├── components/   # common/ (shared UI) and features/ (older feature components)
├── context/      # Authentication context
├── features/     # about, anime, community, favorites, profile, users, watchlist
├── hooks/        # Shared hooks
├── layouts/      # Page layouts
├── pages/        # Route pages
├── services/     # API client
└── utils/        # Helper functions
```

New feature code goes in `features/`.

## Getting started

Start the [backend](../backend/README.md#getting-started) first. Then, from the repository root:

```sh
cd frontend
pnpm install
pnpm dev
```

Open `http://localhost:5173`. The dev server forwards `/api` requests to `http://localhost:3000`.

## Environment variables

No environment file is needed for the default setup.

| Name           | Purpose                                        | Required | Example                       |
| -------------- | ---------------------------------------------- | -------- | ----------------------------- |
| `VITE_API_URL` | Use an API at another address (default `/api`) | Optional | `https://api.example.com/api` |

Do not set `VITE_API_URL` on Vercel.

## Scripts

| Command        | Purpose                      |
| -------------- | ---------------------------- |
| `pnpm dev`     | Start the development server |
| `pnpm build`   | Create a production build    |
| `pnpm preview` | Preview the production build |
| `pnpm lint`    | Run ESLint                   |

## Conventions

- Interface text is in English.
- Anime titles are shown in romaji.
- Colors come from theme tokens, not raw values. Themes are light, dark, and system.
- Design for phones first. The desktop layout starts at 1024px.
- Keep visible focus states, touch targets of at least 44px, and support for reduced motion.
- Import icons only through `components/common/icons.jsx`.
- Render user-written content as plain text.

See the [design guide](../docs/DESIGN.md).

## Build and deployment

```sh
pnpm build
```

The frontend is deployed on Vercel. `vercel.json` rewrites `/api/*` to the backend on Railway, so the browser uses one address for the app, cookies, and CSRF. It also sends other paths to `index.html` and adds basic security headers.

If the backend address changes, update the `destination` in [`vercel.json`](vercel.json).
