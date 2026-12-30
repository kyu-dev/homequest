# HomeQuest end-to-end tests

Playwright journeys that drive the real built app, served by the real Worker on a real local D1, on http://localhost:8793. Commands, boundaries, git and security rules shared by the monorepo are in the [root AGENTS.md](../../AGENTS.md).

## Commands

Run them from the root.

- `pnpm test:e2e`: build the app and the Worker, install Chromium if needed, run every journey. Works on a fresh clone, no secret needed.
- `pnpm --filter @homequest/e2e test:e2e`: journeys only, against a fresh throwaway database in `apps/e2e/.state` (never the developer's local D1).
- `pnpm --filter @homequest/e2e exec playwright test --repeat-each=10 --workers=4`: the stability proof.

`pnpm verify` does not run these journeys; CI runs them in `deploy.yml` before « Migrate and deploy ».

## How it works

- `server.mjs` wipes `apps/e2e/.state`, applies the committed API migrations to it, then starts `wrangler dev` with `wrangler.jsonc`: the built Worker bundle and assets from `apps/api/.cloudflare/output`, a local D1, and test-only values for `BETTER_AUTH_URL` and `BETTER_AUTH_SECRET`.
- Each test signs up its own account and opens its own household through the screens. Better Auth limits sign-ups per client IP, so every browser context sends its own `CF-Connecting-IP` header; the limit in the API is never loosened.
- Journeys assert only what a user sees: roles, French labels and texts. No CSS class, no test id, no component structure, so the app can be refactored without touching them.

## Boundaries

- `apps/e2e` imports nothing from `packages/domain`, `apps/api` or `apps/mobile`: it talks to the built app over HTTP only. `pnpm arch:check` enforces it.
- No `waitForTimeout`, no shared state between tests, `retries: 0`, web-first assertions only.
