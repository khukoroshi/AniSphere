# AniSphere Backend

REST API for AniSphere. See the [project overview](../README.md).

## Stack

- Node.js 24.x (ES modules, `.mjs`)
- Express 5
- MySQL with `mysql2` (no ORM)
- Zod for validation
- `jsonwebtoken` and `bcryptjs` for authentication
- `express-rate-limit`, `multer`, Cloudinary
- Vitest and Supertest

## Source structure

```text
src/
├── app.mjs         # Express setup
├── config/         # Environment, CORS, database, rate limits
├── db/             # Base schema, migrations, database scripts
├── integrations/   # AniList and Cloudinary clients
├── middlewares/    # Auth, CSRF, validation, error handling
├── modules/        # anime, auth, comments, favorites, posts, users, watchlist
└── utils/          # Shared helpers
```

Modules follow a controller-service-model pattern: the controller handles the request, the service holds the rules, and the model talks to the database. Some modules do not need all three layers.

Code outside a module imports only its `index.mjs`, and `integrations/` never imports from `modules/`. `tests/architecture.test.mjs` checks these boundaries.

## Getting started

1. Create an empty database in your MySQL client:

   ```sql
   CREATE DATABASE AniWatchList;
   ```

2. From the repository root:

   ```sh
   cd backend
   pnpm install
   cp .env.example .env
   ```

3. Edit `.env`. Set at least the MySQL values and `JWT_SECRET`. To generate a secret:

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. Build the tables and start the server:

   ```sh
   pnpm migrate
   pnpm dev
   ```

The API runs on `http://localhost:3000/api`. Check it at `http://localhost:3000/api/health`.

## Environment variables

All values below are examples. Never commit `.env`.

| Name                           | Purpose                                                                                  | Required               | Example                         |
| ------------------------------ | ---------------------------------------------------------------------------------------- | ---------------------- | ------------------------------- |
| `PORT`                         | Server port                                                                              | Optional               | `3000`                          |
| `NODE_ENV`                     | Runtime mode (default `development`)                                                     | Set in production      | `development`                   |
| `MYSQL_HOST`                   | Database host                                                                            | Required               | `localhost`                     |
| `MYSQL_PORT`                   | Database port (default `3306`)                                                           | Required in production | `3306`                          |
| `MYSQL_USER`                   | Database user                                                                            | Required               | `example_user`                  |
| `MYSQL_PASSWORD`               | Database password (may be empty locally)                                                 | Required in production | `example_password`              |
| `MYSQL_DATABASE`               | Database name (must already exist)                                                       | Required               | `AniWatchList`                  |
| `DB_SSL`                       | Use TLS for the database                                                                 | Optional               | `false`                         |
| `DB_SSL_CA_PEM`                | Custom CA certificate (PEM)                                                              | Optional               | empty                           |
| `DB_CONNECTION_LIMIT`          | Connection pool size                                                                     | Optional               | `5`                             |
| `JWT_SECRET`                   | Signs login tokens, at least 16 characters                                               | Required               | `example-only-secret-change-me` |
| `JWT_EXPIRES_IN`               | Token lifetime                                                                           | Optional               | `7d`                            |
| `CORS_ORIGINS`                 | Allowed frontend origins, comma-separated, no wildcard (default `http://localhost:5173`) | Required in production | `http://localhost:5173`         |
| `COOKIE_SECURE`                | Send cookies over HTTPS only; must be `true` in production                               | Required in production | `false`                         |
| `COOKIE_SAMESITE`              | `lax` (default), `strict`, or `none` (needs secure cookies)                              | Optional               | `lax`                           |
| `RATE_LIMIT_ENABLED`           | Turns rate limiting on or off (default `true`, keep it on in production)                 | Optional               | `true`                          |
| `TRUST_PROXY`                  | Number of trusted proxies; leave empty without a proxy, never `true`                     | Optional               | empty                           |
| `RATE_LIMIT_<NAME>_MAX`        | Overrides a request limit                                                                | Optional               | `100`                           |
| `RATE_LIMIT_<NAME>_WINDOW_MIN` | Overrides a limit window, in minutes                                                     | Optional               | `15`                            |
| `CLOUDINARY_CLOUD_NAME`        | Cloudinary account                                                                       | For uploads            | `example-cloud`                 |
| `CLOUDINARY_API_KEY`           | Cloudinary key                                                                           | For uploads            | `example-key`                   |
| `CLOUDINARY_API_SECRET`        | Cloudinary secret                                                                        | For uploads            | `example-secret`                |
| `CLOUDINARY_FOLDER`            | Upload folder (default `anisphere`)                                                      | Optional               | `anisphere-dev`                 |

Documented `<NAME>` values: `GLOBAL`, `LOGIN_EMAIL`, `LOGIN_IP`, `REGISTER`, `CATALOG`, `CREATE_ANIME`, `PROFILE_UPDATE`, `FOLLOW`, `FAVORITE`, `FAVORITE_CHARACTER`, `CREATE_POST`, `POST_LIKE`, `CREATE_COMMENT`, `UPLOAD`, `USER_LISTS`.

Without the Cloudinary credentials, image uploads return `503`.

## Database and migrations

- Migrations are numbered files in `src/db/migrations/`.
- A fresh install needs only an empty database and `pnpm migrate`.
- Migrations must be idempotent (safe to run again).
- Migrations do not use `DROP TABLE`, `DROP DATABASE`, `TRUNCATE`, or `DELIMITER`.
- Back up the database before migrating.
- After `git pull`, run `pnpm install` if dependencies changed, and `pnpm migrate` on each device if there are new migrations.

## Testing

Create a separate database whose name ends in `_test`:

```sql
CREATE DATABASE AniWatchList_test;
```

Then, inside `backend/`:

```sh
cp .env.test.example .env.test
```

Edit `.env.test` with your MySQL login, then run:

```sh
pnpm test
```

Tests use Vitest and Supertest. They run only against a `*_test` database and do not call the internet (AniList is mocked). Test files run one at a time because they share the database.

## Scripts

| Command                | Purpose                                  |
| ---------------------- | ---------------------------------------- |
| `pnpm dev`             | Start with auto-reload (nodemon)         |
| `pnpm start`           | Start the server                         |
| `pnpm migrate`         | Apply the database schema and migrations |
| `pnpm test`            | Run tests once                           |
| `pnpm test:watch`      | Run tests in watch mode                  |
| `pnpm catalog:refresh` | Refresh stored catalog data              |

## Security

- The login token is stored in an HttpOnly cookie, which JavaScript cannot read. `Authorization` headers are ignored.
- Authenticated `POST`, `PUT`, `PATCH`, and `DELETE` requests need an `X-CSRF-Token` header that matches the `csrf_token` cookie. This blocks requests forged by other sites.
- CORS allows only the origins in `CORS_ORIGINS`.
- Rate limiting covers the API, with stricter limits on sensitive routes. The health check is excluded.
- Request input is validated with Zod.
- User-written content is plain text and must be rendered as text, not HTML.
- In production, unexpected errors return a generic message without a stack trace.

## Catalog refresh

The catalog is filled by the server from AniList. `pnpm catalog:refresh` is a one-time script that was added to switch stored titles to romaji. Back up the database, preview first, then run it:

```sh
pnpm catalog:refresh --dry-run
pnpm catalog:refresh
```

## Production notes

- **Railway:** set the root directory to `backend` and the health check path to `/api/health`. The free plan can sleep when idle.
- **Database:** TiDB Cloud Starter needs TLS, so set `DB_SSL=true`. Build the schema with `pnpm migrate`.
- **Cookies and CORS:** set `NODE_ENV=production` and `COOKIE_SECURE=true`. List every frontend address in `CORS_ORIGINS`.
- **Proxy:** `TRUST_PROXY` should match the number of proxies. The right setup for Vercel plus Railway is still being investigated.
- **Cloudinary:** use production-only credentials and a separate folder, such as `anisphere-prod`.

## API overview

All routes start with `/api`.

| Area                     | Paths            |
| ------------------------ | ---------------- |
| Authentication           | `/auth`          |
| Watchlist                | `/anime`         |
| Catalog                  | `/catalog/anime` |
| Users, profiles, follows | `/users`         |
| Favorites                | `/favorites`     |
| Posts and comments       | `/posts`         |
| Health                   | `/health`        |

See the [API contract](../docs/API.md) for requests, responses, errors, and limits.
