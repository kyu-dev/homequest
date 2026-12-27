# HomeQuest

## Product vision

HomeQuest is a gamified, shared task manager for the home, built for a couple. It ships as a PWA installed on iOS and Android.

- **Tasks**: household chores such as washing the dishes, cleaning the bedroom or cleaning the toilets. Each task is configurable, with its own recurrence (daily, every N days, specific weekdays, monthly…).
- **Shared**: both partners see the same household, pick up tasks and complete them.
- **Shared pot**: every completed task credits a common points balance ✨ and keeps the household streak 🔥 alive.
- **Quests**: cooperative bonus quests (e.g. "5 loads of laundry") advanced with `+1`, crediting bonus points when done.
- **Rewards**: custom rewards that the couple creates together, pins as a goal and unlocks with the shared pot.
- **Look & feel**: cute, cozy Duolingo-like style led by five animated mascots. Each member picks one: it is their avatar, and it sets the app colours and the installed icon. Light and dark modes, 3D tap buttons, playful micro-animations.

## Stack

| Layer      | Choice                                                         |
| ---------- | -------------------------------------------------------------- |
| Framework  | SvelteKit 3 + Svelte 5 (runes), TypeScript                     |
| Styling    | Tailwind CSS 4, brand tokens in `src/lib/brand/brand.css`, Gabarito (display) and Figtree (body) |
| PWA        | Native SvelteKit service worker + web manifest (no plugin)     |
| Runtime    | Cloudflare Workers via `@sveltejs/adapter-cloudflare`          |
| Database   | Cloudflare D1 (SQLite) with Drizzle ORM / drizzle-kit          |
| Sign-in    | Passkeys with SimpleWebAuthn (`@simplewebauthn/server`, `/browser`) |
| Tooling    | pnpm, `cf` CLI (Cloudflare), wrangler                          |

## Architecture

```
cloudflare.config.ts        Worker config and bindings (D1 `DB` → homequest-db)
vite.config.ts              SvelteKit config (adapter, compiler options)
drizzle.config.ts           drizzle-kit config, migrations output in migrations/
migrations/                 Generated SQL migrations (committed)
static/icons/               App icons per mascot: `<mascot>-any|maskable|apple-<size>.png`, exported from AppIcon.svelte
src/
  app.html                  HTML shell with PWA and iOS meta tags
  service-worker/           Service worker (own tsconfig, WebWorker lib)
  hooks.server.ts           Resolves the session into locals.household / member / passkeyId / mascot, sets `data-mascot`
  lib/
    brand/                  Visual identity
      brand.css             Design tokens: one theme per `data-mascot`, dark mode with `data-mode="dark"`
      roster.ts             Mascot names, stories and lines per mood
      Wordmark.svelte       Logo
      AppIcon.svelte        App icon (`bleed` for the full-square export)
      mascots/              Mascot.svelte (name + mood), one component per character, shared Face/Volume/Joint
      icons/                ObjectIcon (illustrated objects), Glyph (interface icons)
    ui/                     UI kit components, styled only with the brand tokens
    components/             App-specific blocks built with lib/ui (forms, header, icon choice)
    constants.ts            Rooms and their icons, icon choices, member colors, task suggestions
    passkey.ts              Browser side of a passkey request (options, prompt, messages)
    unlock.ts               Wording per platform (Face ID, fingerprint, device)
    dates.ts                Timezone-aware date helpers on YYYY-MM-DD strings
    recurrence.ts           Recurrence rules (next due date, labels), shared client/server
    server/
      auth.ts               HMAC-signed tokens and session cookie, PBKDF2 check of legacy passphrases
      identity.ts           Session → household and member, or nothing if its passkey is gone
      passkeys.ts           Passkey registration, sign-in and review of new devices
      invites.ts            Single-use links that let a member in
      onboarding.ts         Household form parsing
      db/schema.ts          Drizzle schema
      db/index.ts           getDb(): Drizzle client bound to env.DB
      forms.ts              FormData readers, FormError, handleForm()
      look.ts               Mascot in effect (member, else visitor cookie), platform detection
      members.ts            Free mascot and color for a new member
      household.ts          Guards, shared pot, streak computation
      tasks.ts              Task form parsing, completion and undo
      rewards.ts            Rewards, redemption, quest progress
  routes/
    ui-kit/                 Brand board and living UI kit, no session needed
    install/                Public page to pick the icon and install the PWA (`?mascot=`)
    manifest.webmanifest/   Web manifest, icons follow the mascot of the device
    welcome/                Create a household or sign in
    welcome/profile/        Legacy households: pick a profile not protected yet
    join/[token]/           Invite link: first entry of a member, or a new device
    passkey/options/        Starts a passkey request (`purpose`: create, join, protect, enter)
    (app)/                  Authenticated app shell (header + bottom nav)
      +page                 Today: overdue / today / soon, one-tap completion, undo, pinned reward
      tasks/                Task list with room filters, new/, [id]/ (edit, archive, delete)
      rewards/              Rewards and quests, new/, [id]/, quests/new/
      history/              Activity feed and weekly recap per member
      members/              Own profile, household members, log out, mascot/ (own mascot and app icon),
                            access/ (own passkey and devices), [id]/ (invite, new link, remove)
```

## Data model

All tables are scoped by `household_id`. Timestamps are `integer` (ms); calendar days are `text` `YYYY-MM-DD` in the household timezone.

| Table                | Purpose                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `households`         | Name, unique `name_key` (household id, normalized name for legacy ones), `passphrase_hash` (empty without passphrase), `timezone`, `points_balance`, `streak_count`, `last_activity_date` |
| `members`            | Profiles of a household: name, `mascot`, `color`. `avatar_emoji` is unused since the mascots    |
| `passkeys`           | Credential id and public key of a member, who linked it, `needs_review` until a trusted device confirms it |
| `invites`            | SHA-256 of a single-use token for one member, deleted when used                                |
| `tasks`              | Title, room, emoji, points, `recurrence_type` (`once` \| `every_n_days` \| `weekly_days` \| `monthly`), `recurrence_interval`, `recurrence_days_json` (0 = Sunday … 6 = Saturday), `next_due_on`, `active` |
| `task_completions`   | Who did what and when; `completed_on` (local day) and `previous_due_on` (for undo)             |
| `quests`             | Cooperative goals: `target_count`, `current_count`, `bonus_points`, `status` (`active` \| `completed`) |
| `rewards`            | Custom rewards with `cost_points`; at most one `pinned`                                        |
| `reward_redemptions` | Unlocked rewards and points spent                                                              |

`icon_emoji` (tasks, quests, rewards) holds an object name from `brand/icons/objects.ts`. Rows from the MVP hold an emoji: `toObjectName()` maps the known ones, `ItemIcon` renders the others as is.

Business rules:

- Completing a task inserts a completion, credits the pot and sets `next_due_on`: `every_n_days` → completion day + N, `weekly_days` → next configured weekday, `monthly` → same day next month (clamped), `once` → `active = false`.
- Undo is allowed for the latest completion of a task within 24 h: it restores `previous_due_on`, reactivates the task and removes the points.
- The streak is recomputed from distinct `completed_on` days; it is displayed as 0 once a full day is missed.
- Redeeming a reward debits the pot with a conditional update (`points_balance >= cost_points`), so the balance never goes negative.

## Mascot and app icon

- `members.mascot` belongs to one member and drives their theme, avatar, manifest and icon. Only that member can change it: actions write to `locals.member`, never to an id sent by the form.
- Before login, the `hq_mascot` cookie set by `/install?mascot=<name>` picks the look.
- The manifest keeps a single URL and is linked with `crossorigin="use-credentials"` so the cookie is sent. Icon files have one URL per mascot, because Chrome ignores a changed file behind the same URL.
- An installed icon never changes silently: Chrome offers the update, iOS keeps the icon picked at install time, so the user reinstalls from `/install?mascot=<name>`.

## Auth

- One account per member, opened with a passkey (Face ID, fingerprint, device code). No password, no email.
- Creating a household registers the creator's passkey. Every other member enters through an invite link sent from Foyer: 7 days for a first entry, 1 hour for a new device, single use. Only the SHA-256 of the token is stored.
- A device added by link to an account that already has a passkey is flagged `needs_review`. The member sees it on their trusted devices and can disconnect it. A flagged device cannot review devices for 7 days.
- Passkey request: `/passkey/options` validates the form and sets the signed `hq_passkey` cookie (challenge, purpose, member, 5 minutes), the browser prompts, then the form action verifies the `credential` field. Keep a single `fetch` before the prompt: Safari ties it to the tap.
- Session: `hq_session` HttpOnly cookie `{ householdId, memberId, passkeyId }` signed with HMAC-SHA256 using `SESSION_SECRET`. It is valid as long as its passkey exists: deleting a passkey signs its devices out.
- Passkeys are bound to the hostname. Before moving to another domain, serve `/.well-known/webauthn` on the old one (Related Origin Requests) and keep the old hostname as `rpID`, or every member has to be invited again.
- Legacy households keep their shared passphrase (PBKDF2-SHA256, 100 000 iterations) until every member has a passkey, then `passphrase_hash` is emptied. A protected member can no longer be picked with the passphrase.
- `SESSION_SECRET` is a Cloudflare secret binding. Local dev reads `.dev.vars` (copy `.dev.vars.example`) and falls back to a dev-only constant if missing. Deployed Workers throw if it is not set (see Environments and deployment).

Conventions:

- SvelteKit 3 has no `svelte.config.js`: framework options live in `vite.config.ts`.
- Cloudflare config lives in `cloudflare.config.ts` (no `wrangler.jsonc`). Bindings types are generated in `.cloudflare/types`.
- Access bindings with `import { env } from 'cloudflare:workers'`, only in server code (`src/lib/server`, `+page.server.ts`, `+server.ts`, hooks). Not available in prerendered routes.
- Import from `src/lib` with the `#lib` subpath import and an explicit extension (`#lib/server/auth.ts`, `#lib/components/TaskCard.svelte`).
- Mutations are SvelteKit form actions enhanced with `{@attach enhance(...)}`; validation errors throw `FormError` inside `handleForm()`.
- Use declaration tags (`{const x = $derived(...)}`) instead of `{@const}`.
- All DB access goes through `src/lib/server/db`. Schema changes: edit `schema.ts`, then `pnpm db:generate`, never hand-edit generated migrations.
- UI kit: interactive elements have a thick bottom edge, read-only ones are flat. Text on `--hero-500` uses `--on-hero` and stays above WCAG AA (4.5:1).
- Use `ItemIcon` for stored icons, `ObjectIcon` and `Glyph` elsewhere, no emojis in the UI.
- Svelte 5 runes only (`$state`, `$derived`, `$props`, `$effect`), no legacy stores or `export let`.
- Mobile-first UI, designed for standalone PWA mode (safe areas, touch targets).

## Commands

| Command                   | Purpose                                                  |
| ------------------------- | -------------------------------------------------------- |
| `pnpm dev`                | Dev server (runs in workerd, local D1)                   |
| `pnpm check`              | svelte-check + service worker type-check                 |
| `pnpm build`              | Production build (`homequest`)                           |
| `pnpm build:staging`      | Staging build (`homequest-staging`)                      |
| `pnpm preview`            | Preview the build in workerd                             |
| `pnpm db:generate`        | Generate a SQL migration from the Drizzle schema         |
| `pnpm db:migrate:local`   | Apply migrations to the local D1                         |
| `pnpm db:migrate:remote`  | Apply migrations to the production D1                    |
| `pnpm db:migrate:staging` | Apply migrations to the staging D1                       |
| `pnpm deploy`             | Build and deploy production                              |
| `pnpm deploy:staging`     | Build and deploy staging                                 |

## Environments and deployment

| Branch    | Environment | Worker              | D1                     | URL                                         |
| --------- | ----------- | ------------------- | ---------------------- | ------------------------------------------- |
| `main`    | production  | `homequest`         | `homequest-db`         | https://homequest.corporate-as-a-service.workers.dev |
| `staging` | staging     | `homequest-staging` | `homequest-db-staging` | https://homequest-staging.corporate-as-a-service.workers.dev |

- `cloudflare.config.ts` picks the environment from the mode: `staging` → staging, anything else → production. Build with `vite build --mode staging`, then `cf deploy --prebuilt` deploys the recorded build (`cf deploy --mode` cannot pass the mode to `vite build`).
- Work on `staging`, check the staging URL, then merge into `main` to ship to production.
- `.github/workflows/deploy.yml` runs on every push to `main` or `staging` (and manually): `pnpm check`, build, D1 migrations, `cf deploy --prebuilt --force`. `--force` is needed in CI because secrets are managed outside the pipeline.
- GitHub repository secrets: `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, D1: Edit) and `CLOUDFLARE_ACCOUNT_ID`. No credentials live in the repo.
- `SESSION_SECRET` is set once per Worker, with a different value for each:
  `openssl rand -hex 32 | pnpm exec wrangler secret put SESSION_SECRET --name homequest` (and `--name homequest-staging`).

## Git conventions

- Atomic commits, one logical change each, using [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `style:`, `perf:`, `ci:`, `build:`.
- `pnpm check` and `pnpm build` must pass before committing.
- Public repository: never commit secrets (tokens, API keys, `.env*`, `.dev.vars`) or personal data (emails, names, real household data). Use Cloudflare secrets for credentials.
