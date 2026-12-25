# Friendship Quiz & Letters

A Turkish, accountless friendship quiz API with private letters. This repository includes the Worker, D1 schema, shared contracts, and the React frontend. Set `VITE_PROJECT_NAME` to change the displayed project name.

## Run locally

Use Node 22.19+ or Node 24+ and npm. Run the commands from the repository root.

```sh
npm ci
npm run db:migrate
npm run db:seed
```

Start `npm run dev:api` and `npm run dev:web` in separate terminals. Open [the frontend](http://localhost:5173). Vite forwards `/api` to the Worker at port 8787. Use `localhost:5173` consistently because write requests require an exact origin. In development the UI uses an in-browser mock unless `frontend/.env.local` contains `VITE_USE_MOCK=0`. Builds always use the Worker.

The optional seed provides quiz code `DENEM2` and a **local-only** owner secret of 64 zero characters. Seeding again preserves an existing demo quiz. See [backend/.dev.vars.example](backend/.dev.vars.example) for testing Turnstile locally and [frontend/.env.example](frontend/.env.example) for Vite settings.

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

Vitest starts the Cloudflare Workers runtime and applies the real migrations to an isolated D1 database. Build outputs are `backend/dist` and `frontend/dist`. The Worker build uses Wrangler's dry-run mode.

## Repository

- `backend/` contains the Hono Worker, D1 repositories, SQL migrations, local seed, and integration tests.
- `shared/` contains domain constants, Zod schemas, and TypeScript contracts.
- `frontend/` contains the React screens and typed API client.
- `docs/` contains the [product spec](docs/PRODUCT_SPEC.md), [API contract](docs/API_CONTRACT.md), and [frontend handoff](docs/FRONTEND_HANDOFF.md). Existing implementation conventions are in [AGENTS.md](AGENTS.md).

## Deploy to Cloudflare

One Worker serves the UI and the API from one origin, so a free `workers.dev` address is enough. Session cookies are `SameSite=Strict`: do not split the UI and API between `pages.dev` and `workers.dev`.

1. Sign in with `npx wrangler login`, then create the database with `npx wrangler d1 create friendship-quiz`. Put its ID under `env.production` in `backend/wrangler.jsonc`.
2. Set `APP_ORIGIN` in the same section to the exact site address with no trailing slash, for example `https://friendship-quiz.<account subdomain>.workers.dev`.
3. Create a Turnstile widget for that hostname. Copy `frontend/env.production.example` to `frontend/.env.production` (ignored by git) and fill in the site key, the data controller's name and the contact address shown in the KVKK notice.
4. Apply the migrations with `npx wrangler d1 migrations apply friendship-quiz --remote --env production --config backend/wrangler.jsonc`. Reserve the seed for local development.
5. Run `npm run deploy`. It first runs `npm run deploy:check`, which refuses placeholders, Turnstile test keys and the mock.
6. Add the secrets with `npx wrangler secret put TURNSTILE_SECRET --env production --config backend/wrangler.jsonc` and the same command for `BROWSER_SESSION_SECRET`. Generate the latter with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. The API answers 503 to protected requests until both exist. Rotating the browser secret invalidates existing browser identities.

Security headers, including the Content Security Policy, are in `frontend/public/_headers`. A daily cron deletes quizzes `RETENTION_DAYS` (365) after publication together with their answers, names and letters.

## Operational limits

- Workers Free allows 100,000 requests per day, 10 ms CPU per request, and 50 subrequests per invocation. D1 Free includes 5 million rows read and 100,000 rows written per day, with 500 MB per database and 5 GB per account. D1 counts scanned rows and index writes. A high-traffic or heavily populated quiz can exhaust daily quotas, especially from repeated leaderboard reads. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) · [D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- The Worker limits general API traffic to 180 requests per minute per IP. Publication, registration, and owner exchange each have independent limits of 15 requests per minute per IP. Edge limits are approximate and local to Cloudflare locations. Busy shared networks can trigger them. The application uses the edge IP transiently and does not store it. [Workers rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- Browser-based participation is best-effort. Clearing cookies, private browsing, another browser, or browser cookie expiry can produce a new identity. Attempts have no gameplay deadline. An abandoned attempt locks quiz editing and can resume with the original browser identity.
- Permanent deletion removes the quiz and related records from the live D1 database immediately. Cloudflare's platform-level Time Travel can retain historical database states for up to seven days on the Free plan. [D1 limits and Time Travel](https://developers.cloudflare.com/d1/platform/limits/)
