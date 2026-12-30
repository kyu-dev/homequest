# HomeQuest

HomeQuest is a gamified task manager that a couple shares to run their home: chores and surprise quests fill a common pot of points, keep a streak alive and unlock the rewards they create together. One Svelte app ships to the App Store and Google Play with Capacitor, and to the web from the same Cloudflare Worker as the API.

pnpm workspace, TypeScript strict. Before working in a package, read its own file as well as this one:

- [apps/api/AGENTS.md](apps/api/AGENTS.md): Worker, database, business rules, auth, deployment
- [apps/mobile/AGENTS.md](apps/mobile/AGENTS.md): Svelte app, UI kit, native apps
- [apps/e2e/AGENTS.md](apps/e2e/AGENTS.md): end-to-end journeys in a real browser

## Commands

Run them from the root.

- `pnpm dev`: app on http://localhost:5173, API on 8787 (workerd, local D1)
- `pnpm verify`: format check, lint, types, boundaries and every unit and API test, as in CI
- `pnpm test:e2e`: build, then the end-to-end journeys in Chromium, also run in CI before a deployment
- `pnpm build`: build the app, then the Worker that serves it
- `pnpm quest:now`: start a surprise quest in every household of the running `pnpm dev`
- `pnpm format`, `pnpm lint`, `pnpm typecheck`, `pnpm arch:check`, `pnpm test`: one step at a time
- `pnpm --filter @homequest/<domain|api|mobile> test`: tests of one package

## Monorepo boundaries

- `packages/domain`: business rules (dates, recurrence, streak, undo), Zod schemas and catalogs shared by the API and the app. It imports nothing but Zod: no Svelte, Drizzle, Cloudflare, Hono or Capacitor, and no I/O.
- `apps/api`: the Worker. It imports the domain and never the app.
- `apps/mobile`: the app. It imports the domain, and knows the Worker only through the `AppType` type, from `src/lib/api`.
- `apps/e2e`: drives the built app over HTTP. It imports none of the other packages.
- No `any`, no import cycle.

`pnpm arch:check` (dependency-cruiser) and `pnpm lint` (oxlint) enforce the boundaries, locally and in CI. Fix the design, never the rule.

## Tests

- Test behaviour through real code. Never mock Drizzle, the database or a service.
- Domain: unit tests next to each rule, edge cases first (midnight, time zones, month ends, the 24 h limit).

## Git

- Atomic commits, one logical change each, using [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `style:`, `perf:`, `ci:`, `build:`.
- `pnpm verify` and `pnpm build` must pass before committing.
- Every push to `staging` or `main` deploys. Work on `staging`, check the staging URL, then merge into `main` to ship to production.

## Security

- Public repository: never commit secrets (tokens, API keys, `.env*`, `.dev.vars`) or personal data (emails, names, real household data). Credentials live in Cloudflare and GitHub secrets.
- Every query is scoped by `household_id`, taken from the session and never from the request.
