# HomeQuest API

Cloudflare Worker: Hono, Drizzle ORM on D1 (SQLite), SimpleWebAuthn for passkeys. It also serves the static build of the app. Commands, boundaries, git and security rules shared by the monorepo are in the [root AGENTS.md](../../AGENTS.md).

## Commands

Run them from the root.

| Command                             | Purpose                                                                 |
| ----------------------------------- | ----------------------------------------------------------------------- |
| `pnpm --filter @homequest/api test` | API tests                                                               |
| `pnpm preview`                      | Serve the build in workerd on http://localhost:8787, needs `.dev.vars`  |
| `pnpm db:generate`                  | Generate a SQL migration from the Drizzle schema                        |
| `pnpm db:migrate:local`             | Apply migrations to the local D1                                        |
| `pnpm db:migrate:staging`           | Apply migrations to the staging D1                                      |
| `pnpm db:migrate:remote`            | Apply migrations to the production D1                                   |
| `pnpm build:staging`                | Build the app and `homequest-staging` (`pnpm build` builds `homequest`) |
| `pnpm deploy:staging`               | Build and deploy staging                                                |
| `pnpm run deploy`                   | Build and deploy production                                             |

## Structure

- `src/index.ts` sends `/api/*` to `app.ts`, which mounts the features and exports `AppType`, and anything else to `website.ts`: the static app and the link preview of `/join/:token`.
- A feature (`src/features/<name>/`) holds `routes.ts` (Zod validation and HTTP only), `service.ts` (rules applied to the database) and `service.test.ts`, nothing else.
- A feature never imports from another one. Share through `packages/domain` or `src/lib`.
- `src/middleware` turns the Bearer token into the household, member and passkey of the request.

## Conventions

- Every route validates its params and body with a Zod schema from the domain, through `validate()`.
- Expected failures throw `HTTPException` with a message for the user. Errors are always `{ error: string }`.
- Bindings reach the code through Hono's `c.env` only.
- Schema changes: edit `src/lib/db/schema.ts`, then run `pnpm db:generate`. Migrations are committed, never hand-edited.

## Tests

- Tests call the HTTP routes inside workerd (`@cloudflare/vitest-plugin`), on a real D1 with the committed migrations applied. Passkeys use a software authenticator with real signatures.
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

`icon_emoji` (tasks, quests, rewards) holds an object name from `packages/domain/src/icons.ts`. Rows from the MVP hold an emoji.

## Business rules

- Completing a task sends the last completion the screen knows (`lastCompletionId`). If another one came first, nothing is credited: a double tap, a network retry or both partners tapping count once.
- Redeeming a reward sends the last redemption seen (`lastRedemptionId`) and advancing a quest the count seen (`currentCount`), for the same reason.
- Completing, undoing, redeeming and advancing a quest are each one D1 batch whose statements depend on the first one, never a read followed by a write.
- Completing a task inserts a completion, credits the pot and sets `next_due_on`: `every_n_days` → completion day + N, `weekly_days` → next configured weekday, `monthly` → same day next month (clamped), `once` → `active = false`.
- Undo is allowed for the latest completion of a task within 24 h: it restores `previous_due_on`, reactivates the task and removes the points.
- The streak is recomputed from distinct `completed_on` days; it is displayed as 0 once a full day is missed. A repeated completion or undo recomputes it too, so a retry repairs one left behind by an interrupted request.
- A quest advances with `+1` and credits its bonus points when done.
- Redeeming a reward debits the pot with a conditional update (`points_balance >= cost_points`), so the balance never goes negative.
- Only a member can change their own mascot: `PUT /api/household/me/mascot` takes no member id.

## Auth

- One account per member, opened with a passkey (Face ID, fingerprint, device code). No password, no email.
- Creating a household registers the creator's passkey. Every other member enters through an invite link sent from Foyer: 7 days for a first entry, 1 hour for a new device, single use. Only the SHA-256 of the token is stored.
- A device added by link to an account that already has a passkey is flagged `needs_review`. The member sees it on their trusted devices and can disconnect it. A flagged device cannot review devices for 7 days.
- Passkey request: `POST /api/auth/passkey` validates the form and returns the options with a signed `ceremony` (challenge, purpose, member, 5 minutes). The browser prompts, then the final request sends back `ceremony` and `credential`.
- Session: Bearer token `{ householdId, memberId, passkeyId }` signed with HMAC-SHA256 using `SESSION_SECRET`, valid one year and as long as its passkey exists: deleting a passkey signs its devices out.
- 401 means no session, 403 a legacy session without a profile.
- Passkeys are bound to the hostname. Before moving to another domain, serve `/.well-known/webauthn` on the old one (Related Origin Requests) and keep the old hostname as `rpID`, or every member has to be invited again.
- Legacy households keep their shared passphrase (PBKDF2-SHA256, 100 000 iterations) until every member has a passkey, then `passphrase_hash` is emptied. A protected member can no longer be picked with the passphrase.

## Environments and deployment

| Branch    | Environment | Worker              | D1                     | URL                                                |
| --------- | ----------- | ------------------- | ---------------------- | -------------------------------------------------- |
| `main`    | production  | `homequest`         | `homequest-db`         | https://homequest.kyufondation.workers.dev         |
| `staging` | staging     | `homequest-staging` | `homequest-db-staging` | https://homequest-staging.kyufondation.workers.dev |

- `.github/workflows/deploy.yml` runs on every push to `main` or `staging`: `pnpm verify`, build, D1 migrations, `cf deploy --prebuilt --force`. `--force` is needed in CI because secrets are managed outside the pipeline.
- `cloudflare.config.ts` picks the environment from the mode: `staging` → staging, anything else → production. Build with `pnpm build:staging`, then `cf deploy --prebuilt` deploys the recorded build: `cf deploy --mode` cannot pass the mode to `vite build`.
- The first deployment of the monorepo signs everyone out once: the session cookie is replaced by a Bearer token. Passkeys and passphrases stay valid, so each member only signs in again.

## Secrets

- GitHub repository secrets: `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, D1: Edit) and `CLOUDFLARE_ACCOUNT_ID`.
- `SESSION_SECRET` is a Cloudflare secret binding, set once per Worker with a different value for each. Deployed Workers throw without it.
  `openssl rand -hex 32 | pnpm --filter @homequest/api exec wrangler secret put SESSION_SECRET --name homequest` (and `--name homequest-staging`)
- Local dev reads `.dev.vars` (copy `.dev.vars.example`, needed by `pnpm preview`) and falls back to a dev-only constant if it is missing.
