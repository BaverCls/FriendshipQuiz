# Friendship Quiz & Letters

A Turkish, accountless friendship quiz API with private letters. This repository includes the Worker, D1 schema, shared contracts, and a minimal React shell for the frontend handoff. Set `VITE_PROJECT_NAME` to change the displayed project name.

## Run locally

Use Node 22.19+ or Node 24+ and npm. Run the commands from the repository root.

```sh
npm ci
npm run db:migrate
npm run db:seed
```

Start `npm run dev:api` and `npm run dev:web` in separate terminals. Open [the frontend](http://localhost:5173). Vite forwards `/api` to the Worker at port 8787. Use `localhost:5173` consistently because write requests require an exact origin. The shell can check the API connection.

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
- `frontend/` contains the Vite shell and typed API client.
- `docs/` contains the [product spec](docs/PRODUCT_SPEC.md), [API contract](docs/API_CONTRACT.md), and [frontend handoff](docs/FRONTEND_HANDOFF.md). Existing implementation conventions are in [AGENTS.md](AGENTS.md).

## Future Cloudflare setup

1. Create a D1 database on the Free plan. Set its real ID and name in `backend/wrangler.jsonc` under `env.production`. Apply the checked-in migrations to that database with `npx wrangler d1 migrations apply friendship-quiz --remote --env production --config backend/wrangler.jsonc`. Reserve the seed for local development.
2. Assign same-site HTTPS hostnames to the Pages frontend and Worker, for example `quiz.example.com` and `api.example.com`. Set production `APP_ORIGIN` to the exact frontend origin with no trailing slash. Configure the Worker custom domain in Cloudflare. The prepared config disables public Workers development and preview URLs.
3. Configure a Turnstile widget for the frontend hostname. Add `TURNSTILE_SECRET` and an independently generated 32-byte lowercase hex `BROWSER_SESSION_SECRET` as Worker secrets in the production environment. Use `npx wrangler secret put SECRET_NAME --env production --config backend/wrangler.jsonc` for each secret. Generate the browser signing key with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Rotating it invalidates existing browser identities and breaks attempt recovery for them. Production requires Turnstile and verifies the widget hostname and action.
4. Build Pages using `npm run build:web` and output directory `frontend/dist`. Set `VITE_API_ORIGIN` to the Worker origin and `VITE_TURNSTILE_SITE_KEY` to the public widget key. Use the production environment explicitly for future Worker deployments. Pages supports the SPA routes once the frontend router is implemented.

No Cloudflare resources are necessary for local development. The production configuration uses placeholders until the domain, D1 database, and secrets are supplied. The current Pages bundle is the API connection shell.

## Operational limits

- Workers Free allows 100,000 requests per day, 10 ms CPU per request, and 50 subrequests per invocation. D1 Free includes 5 million rows read and 100,000 rows written per day, with 500 MB per database and 5 GB per account. D1 counts scanned rows and index writes. A high-traffic or heavily populated quiz can exhaust daily quotas, especially from repeated leaderboard reads. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) · [D1 limits](https://developers.cloudflare.com/d1/platform/limits/)
- The Worker limits general API traffic to 180 requests per minute per IP. Publication, registration, and owner exchange each have independent limits of 15 requests per minute per IP. Edge limits are approximate and local to Cloudflare locations. Busy shared networks can trigger them. The application uses the edge IP transiently and does not store it. [Workers rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- Browser-based participation is best-effort. Clearing cookies, private browsing, another browser, or browser cookie expiry can produce a new identity. Attempts have no gameplay deadline. An abandoned attempt locks quiz editing and can resume with the original browser identity.
- Permanent deletion removes the quiz and related records from the live D1 database immediately. Cloudflare's platform-level Time Travel can retain historical database states for up to seven days on the Free plan. [D1 limits and Time Travel](https://developers.cloudflare.com/d1/platform/limits/)
