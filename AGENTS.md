# HomeQuest

## Product vision

HomeQuest is a gamified, shared task manager for the home, built for a couple. It ships as a PWA installed on iOS and Android.

- **Tasks**: household chores such as washing the dishes, cleaning the bedroom or cleaning the toilets. Each task is configurable, with its own recurrence (daily, every N days, specific weekdays, monthly…).
- **Shared**: both partners see the same household, pick up tasks and complete them.
- **Quests**: completing tasks earns progress towards quests (streaks, goals, challenges).
- **Rewards**: custom rewards that the couple creates together and unlocks with earned points.

## Stack

| Layer      | Choice                                                         |
| ---------- | -------------------------------------------------------------- |
| Framework  | SvelteKit 3 + Svelte 5 (runes), TypeScript                     |
| Styling    | Tailwind CSS 4                                                 |
| PWA        | Native SvelteKit service worker + web manifest (no plugin)     |
| Runtime    | Cloudflare Workers via `@sveltejs/adapter-cloudflare`          |
| Database   | Cloudflare D1 (SQLite) with Drizzle ORM / drizzle-kit          |
| Tooling    | pnpm, `cf` CLI (Cloudflare), wrangler                          |

## Architecture

```
cloudflare.config.ts        Worker config and bindings (D1 `DB` → homequest-db)
vite.config.ts              SvelteKit config (adapter, compiler options)
drizzle.config.ts           drizzle-kit config, migrations output in migrations/
migrations/                 Generated SQL migrations (committed)
static/                     manifest.webmanifest, icons
src/
  app.html                  HTML shell with PWA and iOS meta tags
  service-worker/           Service worker (own tsconfig, WebWorker lib)
  lib/
    server/db/schema.ts     Drizzle schema
    server/db/index.ts      getDb(): Drizzle client bound to env.DB
  routes/                   Pages, layouts, server load/actions
```

Conventions:

- SvelteKit 3 has no `svelte.config.js`: framework options live in `vite.config.ts`.
- Cloudflare config lives in `cloudflare.config.ts` (no `wrangler.jsonc`). Bindings types are generated in `.cloudflare/types`.
- Access bindings with `import { env } from 'cloudflare:workers'`, only in server code (`src/lib/server`, `+page.server.ts`, `+server.ts`, hooks). Not available in prerendered routes.
- All DB access goes through `src/lib/server/db`. Schema changes: edit `schema.ts`, then `pnpm db:generate`, never hand-edit generated migrations.
- Svelte 5 runes only (`$state`, `$derived`, `$props`, `$effect`), no legacy stores or `export let`.
- Mobile-first UI, designed for standalone PWA mode (safe areas, touch targets).

## Commands

| Command                  | Purpose                                              |
| ------------------------ | ---------------------------------------------------- |
| `pnpm dev`               | Dev server (runs in workerd, local D1)               |
| `pnpm check`             | svelte-check + service worker type-check             |
| `pnpm build`             | Production build                                     |
| `pnpm preview`           | Preview the build in workerd                         |
| `pnpm db:generate`       | Generate a SQL migration from the Drizzle schema     |
| `pnpm db:migrate:local`  | Apply migrations to the local D1                     |
| `pnpm db:migrate:remote` | Apply migrations to the remote D1                    |
| `pnpm deploy`            | Build and deploy the Worker to Cloudflare            |

## First-time Cloudflare setup

1. `pnpm exec cf auth login`
2. `pnpm exec cf d1 create --name homequest-db`, then copy the returned database ID.
3. Put the database ID in `cloudflare.config.ts` and in the `db:migrate:*` scripts of `package.json` (already done for the current database).
4. `pnpm db:migrate:remote`, then `pnpm deploy`.

## Git conventions

- Atomic commits, one logical change each, using [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `style:`, `perf:`, `ci:`, `build:`.
- `pnpm check` and `pnpm build` must pass before committing.
- Public repository: never commit secrets (tokens, API keys, `.env*`, `.dev.vars`) or personal data (emails, names, real household data). Use Cloudflare secrets for credentials.
