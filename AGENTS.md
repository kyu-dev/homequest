# HomeQuest

## Product vision

HomeQuest is a gamified, shared task manager for the home, built for a couple. One Svelte app ships to the App Store and Google Play with Capacitor, and to the web from the same Worker as the API.

- **Tasks**: household chores such as washing the dishes, cleaning the bedroom or cleaning the toilets. Each task is configurable, with its own recurrence (daily, every N days, specific weekdays, monthly…).
- **Shared**: both partners see the same household, pick up tasks and complete them.
- **Shared pot**: every completed task credits a common points balance ✨ and keeps the household streak 🔥 alive.
- **Quests**: cooperative bonus quests (e.g. "5 loads of laundry") advanced with `+1`, crediting bonus points when done.
- **Rewards**: custom rewards that the couple creates together, pins as a goal and unlocks with the shared pot.
- **Look & feel**: cute, cozy Duolingo-like style led by five animated mascots. Each member picks one: it is their avatar, and it sets the app colours and the app icon. Light and dark modes, 3D tap buttons, playful micro-animations.

## Stack

| Layer    | Choice                                                                                       |
| -------- | -------------------------------------------------------------------------------------------- |
| Monorepo | pnpm workspace, TypeScript strict, dependency-cruiser for the boundaries                     |
| Domain   | Plain TypeScript and Zod                                                                     |
| API      | Hono on Cloudflare Workers, Drizzle ORM on D1 (SQLite), SimpleWebAuthn for passkeys          |
| App      | SvelteKit 3 + Svelte 5 (runes) as a static SPA, Capacitor 9, typed client with `hono/client` |
| Styling  | Tailwind CSS 4, brand tokens in `brand/brand.css`, Gabarito (display) and Figtree (body)     |
| Tests    | Vitest, inside workerd with a real D1 for the API (`@cloudflare/vitest-plugin`)              |
| Quality  | oxlint, oxfmt, all checks behind `pnpm verify`                                               |
| Tooling  | pnpm, `cf` CLI (Cloudflare), wrangler                                                        |

## Architecture

```
tsconfig.base.json          Strict compiler options, extended by every package
.dependency-cruiser.mjs     Import boundaries
.oxlintrc.json              Lint rules
.oxfmtrc.json               Format options
scripts/check-source.sh     File names of a feature, which no linter can check
packages/domain/src/        Business rules, no framework, no I/O
  dates.ts recurrence.ts streak.ts undo.ts   Rules, each with its tests
  schemas.ts                Zod schemas and input types shared by the API and the app
  catalog.ts icons.ts mascots.ts members.ts invites.ts
apps/api/                   Cloudflare Worker
  cloudflare.config.ts      Worker config and bindings, production and staging
  migrations/               Generated SQL migrations (committed)
  src/
    index.ts                Worker entry: `/api/*` → app.ts, anything else → website.ts
    app.ts                  Mounts the features, exports `AppType`
    website.ts              Static app, and the link preview of `/join/:token`
    features/<name>/        auth, household, tasks, rewards, history
      routes.ts             Zod validation and HTTP only
      service.ts            Rules applied to the database
      service.test.ts       Integration tests through the HTTP routes
    middleware/             Bearer token → household, member, passkey
    lib/                    db/ (schema, client, pot), session, crypto, origins, validate
  test/                     Real migrations, test households, software passkey authenticator
apps/mobile/                Svelte app, static build in build/
  capacitor.config.ts
  static/                   App icons per mascot, `_headers`
  src/
    lib/brand/              Visual identity: tokens, mascots, icons
    lib/ui/                 UI kit, props in and events out
    lib/components/         App blocks built with lib/ui
    lib/api/                Typed client, session token, account ceremonies, `createAction`
    lib/native/             Thin facade over Capacitor, each with a web fallback
    routes/                 Screens: `(app)/` signed in, `welcome/`, `join/[token]/`
    ui-kit/                 Brand board, served by `pnpm dev` at /ui-kit, left out of production builds
```

## Boundaries

`pnpm arch:check` (dependency-cruiser and `scripts/check-source.sh`) and `pnpm lint` (oxlint) enforce these rules, locally and in CI. Fix the design, never the rule.

- `packages/domain` imports nothing but Zod: no Svelte, Drizzle, Cloudflare, Hono or Capacitor.
- `apps/api/src/features/<A>` never imports from `features/<B>`. Share through `packages/domain` or `apps/api/src/lib`.
- A feature holds `routes.ts`, `service.ts` and `service.test.ts`, nothing else.
- `lib/ui` imports `lib/brand` and pure types. Never `api/`, `native/` or `components/`.
- `lib/brand` imports only the domain.
- `lib/native` is the only place that imports Capacitor and its plugins. It knows nothing about the API or the screens.
- `lib/api` is the only place that knows the Worker, and only through the `AppType` type.
- No `any`, no import cycle.

## Tests

- Test behaviour through real code. Never mock Drizzle, the database or a service.
- Domain: unit tests next to each rule, edge cases first (midnight, time zones, month ends, the 24 h limit).
- API: tests call the HTTP routes inside workerd, on a real D1 with the committed migrations applied. Passkeys use a software authenticator with real signatures.
- App: tests run `lib/api` against a fake `fetch` and `localStorage`, the only two things replaced.
- Every new route needs a test that household B can neither read nor change the data of household A.
- Anything that moves points needs a test with two simultaneous requests.

## Data model

All tables are scoped by `household_id`. Timestamps are `integer` (ms); calendar days are `text` `YYYY-MM-DD` in the household timezone.

| Table                | Purpose                                                                                                                                                                                                    |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `households`         | Name, unique `name_key` (household id, normalized name for legacy ones), `passphrase_hash` (empty without passphrase), `timezone`, `points_balance`, `streak_count`, `last_activity_date`                  |
| `members`            | Profiles of a household: name, `mascot`, `color`. `avatar_emoji` is unused since the mascots                                                                                                               |
| `passkeys`           | Credential id and public key of a member, who linked it, `needs_review` until a trusted device confirms it                                                                                                 |
| `invites`            | SHA-256 of a single-use token for one member, deleted when used                                                                                                                                            |
| `tasks`              | Title, room, emoji, points, `recurrence_type` (`once` \| `every_n_days` \| `weekly_days` \| `monthly`), `recurrence_interval`, `recurrence_days_json` (0 = Sunday … 6 = Saturday), `next_due_on`, `active` |
| `task_completions`   | Who did what and when; `completed_on` (local day) and `previous_due_on` (for undo)                                                                                                                         |
| `quests`             | Cooperative goals: `target_count`, `current_count`, `bonus_points`, `status` (`active` \| `completed`)                                                                                                     |
| `rewards`            | Custom rewards with `cost_points`; at most one `pinned`                                                                                                                                                    |
| `reward_redemptions` | Unlocked rewards and points spent                                                                                                                                                                          |

`icon_emoji` (tasks, quests, rewards) holds an object name from `packages/domain/src/icons.ts`, drawn in `brand/icons/objects.ts`. Rows from the MVP hold an emoji: `toObjectName()` maps the known ones, `ItemIcon` renders the others as is.

Business rules:

- Completing a task sends the last completion the screen knows (`lastCompletionId`). If another one came first, nothing is credited: a double tap, a network retry or both partners tapping count once.
- Redeeming a reward sends the last redemption seen (`lastRedemptionId`) and advancing a quest the count seen (`currentCount`), for the same reason.
- Completing, undoing, redeeming and advancing a quest are each one D1 batch whose statements depend on the first one, never a read followed by a write.
- Completing a task inserts a completion, credits the pot and sets `next_due_on`: `every_n_days` → completion day + N, `weekly_days` → next configured weekday, `monthly` → same day next month (clamped), `once` → `active = false`.
- A repeated completion or undo recomputes the streak, so a retry repairs one left behind by an interrupted request.
- Undo is allowed for the latest completion of a task within 24 h: it restores `previous_due_on`, reactivates the task and removes the points.
- The streak is recomputed from distinct `completed_on` days; it is displayed as 0 once a full day is missed.
- Redeeming a reward debits the pot with a conditional update (`points_balance >= cost_points`), so the balance never goes negative.

## Mascot and app icon

- `members.mascot` belongs to one member and drives their theme, avatar and app icon. Only that member can change it: `PUT /api/household/me/mascot` takes no member id.
- Native app: `lib/native/app-icon.ts` switches to the alternate icon named after the mascot.
- Web: favicon, `apple-touch-icon` and `/manifests/<mascot>.webmanifest` follow the mascot. An icon already on a home screen keeps the mascot it was added with.
- The last mascot is kept in `localStorage` (`hq_mascot`) so the first paint has the right colours.

## Auth

- One account per member, opened with a passkey (Face ID, fingerprint, device code). No password, no email.
- Creating a household registers the creator's passkey. Every other member enters through an invite link sent from Foyer: 7 days for a first entry, 1 hour for a new device, single use. Only the SHA-256 of the token is stored.
- A device added by link to an account that already has a passkey is flagged `needs_review`. The member sees it on their trusted devices and can disconnect it. A flagged device cannot review devices for 7 days.
- Passkey request: `POST /api/auth/passkey` validates the form and returns the options with a signed `ceremony` (challenge, purpose, member, 5 minutes). The browser prompts, then the final request sends back `ceremony` and `credential`. Keep a single `fetch` before the prompt: Safari ties it to the tap.
- Session: Bearer token `{ householdId, memberId, passkeyId }` signed with HMAC-SHA256 using `SESSION_SECRET`, valid one year and as long as its passkey exists: deleting a passkey signs its devices out. The app keeps it in the Keychain or Keystore, and in `localStorage` on the web.
- 401 means no session: the app goes to `/welcome`. 403 means a legacy session without a profile: it goes to `/welcome/profile`.
- Passkeys are bound to the hostname. Before moving to another domain, serve `/.well-known/webauthn` on the old one (Related Origin Requests) and keep the old hostname as `rpID`, or every member has to be invited again.
- Legacy households keep their shared passphrase (PBKDF2-SHA256, 100 000 iterations) until every member has a passkey, then `passphrase_hash` is emptied. A protected member can no longer be picked with the passphrase.
- `SESSION_SECRET` is a Cloudflare secret binding. Local dev reads `apps/api/.dev.vars` (copy `.dev.vars.example`, needed by `pnpm preview`) and falls back to a dev-only constant if missing. Deployed Workers throw if it is not set (see Environments and deployment).

## Conventions

- Every route validates its params and body with a Zod schema from the domain, through `validate()`. Expected failures throw `HTTPException` with a message for the user; errors are always `{ error: string }`.
- Every query is scoped by `household_id`, taken from the session and never from the request.
- Schema changes: edit `apps/api/src/lib/db/schema.ts`, then `pnpm db:generate`, never hand-edit generated migrations.
- Bindings reach the code through Hono's `c.env` only.
- `+page.ts` loads use `load()` from `lib/api/client.ts`, changes use `send()` inside `createAction()` or `SubmitForm`, then `refreshAll()` or `goto(url, { refreshAll: true })`.
- SvelteKit 3 has no `svelte.config.js`: framework options live in `vite.config.ts`. Import from `src/lib` with `#lib/` and an explicit extension.
- Use declaration tags (`{const x = $derived(...)}`) instead of `{@const}`.
- Svelte 5 runes only (`$state`, `$derived`, `$props`, `$effect`), no legacy stores or `export let`.
- UI kit: interactive elements have a thick bottom edge, read-only ones are flat. Text on `--hero-500` uses `--on-hero` and stays above WCAG AA (4.5:1).
- Use `ItemIcon` for stored icons, `ObjectIcon` and `Glyph` elsewhere, no emojis in the UI.
- Mobile-first UI: safe areas, touch targets.

## Commands

Run them from the root.

| Command                   | Purpose                                                        |
| ------------------------- | -------------------------------------------------------------- |
| `pnpm dev`                | App on http://localhost:5173, API on 8787 (workerd, local D1)  |
| `pnpm verify`             | Format check, lint, types, boundaries and every test, as in CI |
| `pnpm format`             | Format the repository                                          |
| `pnpm lint`               | Lint TypeScript and the scripts of Svelte files                |
| `pnpm typecheck`          | Type-check every package                                       |
| `pnpm arch:check`         | Check the boundaries                                           |
| `pnpm test`               | Domain, API and app tests                                      |
| `pnpm build`              | Build the app, then the Worker that serves it (`homequest`)    |
| `pnpm build:staging`      | Same for `homequest-staging`                                   |
| `pnpm preview`            | Serve the build in workerd on http://localhost:8787            |
| `pnpm db:generate`        | Generate a SQL migration from the Drizzle schema               |
| `pnpm db:migrate:local`   | Apply migrations to the local D1                               |
| `pnpm db:migrate:remote`  | Apply migrations to the production D1                          |
| `pnpm db:migrate:staging` | Apply migrations to the staging D1                             |
| `pnpm run deploy`         | Build and deploy production                                    |
| `pnpm deploy:staging`     | Build and deploy staging                                       |

## Native apps

- The iOS and Android projects are not in the repo yet: run `pnpm exec cap add ios` and `pnpm exec cap add android` in `apps/mobile`, then commit them.
- `pnpm --filter @homequest/mobile native:sync` builds the app against the production API and copies it into the native projects (`native:sync:staging` for staging). `VITE_API_ORIGIN` is empty on the web, where the app and the API share the same origin.

Before the first store build:

- Passkeys on iOS: serve `/.well-known/apple-app-site-association` with `webcredentials` and the Apple team id, and add the associated domain.
- Passkeys on Android: serve `/.well-known/assetlinks.json`, and add the `android:apk-key-hash:…` origin of the signing key to `relyingParty()` in `apps/api/src/lib/origins.ts`.
- Icons: add one alternate icon per mascot, named after it, to both native projects.

## Environments and deployment

| Branch    | Environment | Worker              | D1                     | URL                                                |
| --------- | ----------- | ------------------- | ---------------------- | -------------------------------------------------- |
| `main`    | production  | `homequest`         | `homequest-db`         | https://homequest.kyufondation.workers.dev         |
| `staging` | staging     | `homequest-staging` | `homequest-db-staging` | https://homequest-staging.kyufondation.workers.dev |

- `cloudflare.config.ts` picks the environment from the mode: `staging` → staging, anything else → production. Build with `pnpm build:staging`, then `cf deploy --prebuilt` deploys the recorded build (`cf deploy --mode` cannot pass the mode to `vite build`).
- Work on `staging`, check the staging URL, then merge into `main` to ship to production.
- `.github/workflows/deploy.yml` runs on every push to `main` or `staging`: `pnpm verify`, build, D1 migrations, `cf deploy --prebuilt --force`. `--force` is needed in CI because secrets are managed outside the pipeline.
- The first deployment of the monorepo signs everyone out once: the session cookie is replaced by a Bearer token. Passkeys and passphrases stay valid, so each member only signs in again.
- GitHub repository secrets: `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, D1: Edit) and `CLOUDFLARE_ACCOUNT_ID`. No credentials live in the repo.
- `SESSION_SECRET` is set once per Worker, with a different value for each:
  `openssl rand -hex 32 | pnpm --filter @homequest/api exec wrangler secret put SESSION_SECRET --name homequest` (and `--name homequest-staging`).

## Git conventions

- Atomic commits, one logical change each, using [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `style:`, `perf:`, `ci:`, `build:`.
- `pnpm verify` and `pnpm build` must pass before committing.
- Public repository: never commit secrets (tokens, API keys, `.env*`, `.dev.vars`) or personal data (emails, names, real household data). Use Cloudflare secrets for credentials.
