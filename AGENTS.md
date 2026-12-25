# Repository guide

- Use Node 22.19+ or Node 24+. From the root run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` before handing off changes.
- Read `docs/PRODUCT_SPEC.md`, `docs/API_CONTRACT.md`, and `docs/FRONTEND_HANDOFF.md`. The frontend belongs in `frontend/` and imports contracts from `shared/`. Keep public copy in Turkish and the project name configurable.
- Keep D1 statements parameterized. Use atomic D1 batches for related writes and include a versioned migration for schema changes. Do not change existing applied migrations.
- A quiz has exactly ten ordered questions and four options each. The first attempt locks editing. Closed quizzes accept valid existing attempts. Server-side progression and scoring are authoritative.
- Use response allowlists. Correct options appear only in owner management details. Letters are owner-only. The public-facing leaderboard exposes display name, score, and rank only for authorized viewers.
- Keep quiz codes, signed browser identities, and owner credentials separate. Use fragment links and exchange owner secrets through the API. Never log secrets, cookies, letters, or private request bodies. Use text rendering for user content.
- Preserve exact-origin checks, credentialed CORS, signed or opaque cookies, and the production Turnstile requirement. Test authorization and concurrency with the Workers Vitest suite.
- Keep the seed local. Run deployment and remote resource changes only when requested.
