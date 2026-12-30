# HomeQuest API

Cloudflare Worker: Hono, Drizzle ORM on D1 (SQLite), Better Auth for email + password sign-in. It also serves the static build of the app. Commands, boundaries, git and security rules shared by the monorepo are in the [root AGENTS.md](../../AGENTS.md).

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
- `src/lib/auth.ts` builds a Better Auth instance per request from the D1 binding; `src/middleware` turns its session into the household and member of the request. Better Auth owns `/api/auth/*`, invites live under `/api/invites`.

## Conventions

- Every route validates its params and body with a Zod schema from the domain, through `validate()`.
- Expected failures throw `HTTPException` with a message for the user. Errors are always `{ error: string }`.
- Bindings reach the code through Hono's `c.env` only.
- Schema changes: edit `src/lib/db/schema.ts`, then run `pnpm db:generate`. Migrations are committed, never hand-edited.

## Tests

- Tests call the HTTP routes inside workerd (`@cloudflare/vitest-plugin`), on a real D1 with the committed migrations applied. Accounts are created through the real Better Auth sign-up endpoint.
- Every new route needs a test that household B can neither read nor change the data of household A.
- Anything that moves points needs a test with two simultaneous requests.

## Data model

All tables are scoped by `household_id`, except the Better Auth tables (`user`, `session`, `account`, `verification`) which are global. Timestamps are `integer` (ms); calendar days are `text` `YYYY-MM-DD` in the household timezone.

| Table                | Purpose                                                                                                                                                                                                                                                                                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user`               | Better Auth account: `name`, unique `email`, `email_verified`, `image`                                                                                                                                                                                                                                                                                    |
| `session`            | Better Auth session: unique `token`, `expires_at`, `user_id`                                                                                                                                                                                                                                                                                              |
| `account`            | Better Auth credential / OAuth link: `provider_id` (`credential` for email + password), `account_id`, `user_id`, `password` hash, OAuth tokens — ready for Apple / Google later                                                                                                                                                                           |
| `verification`       | Better Auth verification tokens (email verification, password reset)                                                                                                                                                                                                                                                                                      |
| `households`         | Name, unique `name_key` (household id, normalized name for legacy ones), `timezone`, `points_balance`, `streak_count`, `last_activity_date`. `passphrase_hash` is legacy, kept inert                                                                                                                                                                      |
| `members`            | Profiles of a household: name, `mascot`, `color`, unique `user_id` linking the Better Auth account (null until claimed). `avatar_emoji` is unused since the mascots                                                                                                                                                                                       |
| `invites`            | SHA-256 of a single-use token for one member, deleted when used                                                                                                                                                                                                                                                                                           |
| `tasks`              | Title, room, emoji, points (fixed by the effort level: 5, 10, 20 or 30), `recurrence_type` (`once` \| `every_n_days` \| `weekly_days` \| `monthly`), `recurrence_interval`, `recurrence_days_json` (0 = Sunday … 6 = Saturday), `next_due_on`, `active`, `shared`, `skipped_from_on` + `skipped_at` (last skip, for its undo), `deleted_at` (soft delete) |
| `task_completions`   | Who did what and when; `completed_on` (local day), `previous_due_on` (for undo) and `shared` and `multiplier` (snapshots of the task and of the bonus when it was done; `points_awarded` already includes the multiplier)                                                                                                                                 |
| `boosts`             | Timed bonus: `title`, `icon_emoji`, `multiplier` (2 to 5), optional `room` scope, `ends_at`                                                                                                                                                                                                                                                               |
| `skip_days`          | `household_id` + `day` (composite key): local days on which a task of the household was skipped; neutral for the streak                                                                                                                                                                                                                                   |
| `quests`             | Cooperative goals: `target_count`, `current_count`, `bonus_points`, `status` (`active` \| `completed`)                                                                                                                                                                                                                                                    |
| `rewards`            | Custom rewards with `cost_points`; at most one `pinned`, `deleted_at` (soft delete)                                                                                                                                                                                                                                                                       |
| `reward_redemptions` | Unlocked rewards and points spent                                                                                                                                                                                                                                                                                                                         |

The `passkeys` table and `households.passphrase_hash` are kept in the schema but no longer read or written: dropping them would risk a destructive rebuild of `households` on D1, so the legacy storage stays inert instead. `icon_emoji` (tasks, quests, rewards) holds an object name from `packages/domain/src/icons.ts`. Rows from the MVP hold an emoji.

## Business rules

- Task points come from four effort levels: Rapide (5), Moyen (10), Long (20), Grosse corvée (30). Creating or editing a task accepts only these values. `effortFromPoints` finds the level of any points, nearest first, ties up; migration 0005 snapped every stored row to a level, so a reloaded form always submits a valid value. A tab opened before the update that submits legacy points unchanged gets a 400: reload the task.
- Completing a task sends the last completion the screen knows (`lastCompletionId`). If another one came first, nothing is credited: a double tap, a network retry or both partners tapping count once.
- Redeeming a reward sends the last redemption seen (`lastRedemptionId`) and advancing a quest the count seen (`currentCount`), for the same reason.
- Completing, undoing, redeeming and advancing a quest are each one D1 batch whose statements depend on the first one, never a read followed by a write.
- Completing a task inserts a completion, credits the pot and sets `next_due_on`: `every_n_days` → completion day + N, `weekly_days` → next configured weekday, `monthly` → same day next month (clamped), `once` → `active = false`.
- Undo is allowed for the latest completion of a task within 24 h: it restores `previous_due_on`, reactivates the task and removes the points.
- The streak is recomputed from distinct `completed_on` days; it is displayed as 0 once a full day is missed. A repeated completion or undo recomputes it too, so a retry repairs one left behind by an interrupted request.
- Deleting a task is soft: `deleted_at` is set and the task disappears from every list, read, edit and completion (404), while its completions, points, streak days and history stay. Undoing a completion of a deleted task removes its points and the completion but never brings the task back. Deleting twice answers 404. This replaces the old refusal (409) to delete a task with completions.
- Deleting a reward is soft (`rewards.deleted_at`, and it is unpinned): it leaves every list, read, edit, pin and unlock (404), while its `reward_redemptions` stay and the journal keeps reading them. A hard delete would cascade over them.
- Skipping (`POST /api/tasks/:id/skip`, `{ seenDueOn, lastCompletionId }`) only concerns the current occurrence (`next_due_on <= today`) of an active recurring task. Model: no row is written in `task_completions`; the task's `next_due_on` moves to what a completion today would give, and the previous date is kept in `skipped_from_on` with `skipped_at`. Why: a skip is not an event Arthur wants to browse (no history, no points, no streak day), so a completion-like table would be weight for nothing; two nullable columns are enough to undo it. It never touches points. A skip writes its local day in `skip_days` (insert or ignore) and refreshes the streak: a skipped day without a completion is neutral, it adds nothing to the streak but does not cut it, so done / only task skipped / done makes 2, and the displayed streak is still alive the day after a skip (`computeStreak(activeDays, skippedDays)`; `households.last_activity_date` is the latest active or skipped day, which `effectiveStreak` reads). Undoing a skip releases its day unless another task of the household is still skipped that day (a task completed afterwards forgets its skip, so that rare case can release the day early).
- A skip is one conditional update (`next_due_on = seenDueOn` and the last completion still the one seen), so a double tap, both partners, or a skip racing a completion move the task once. Completing can send `seenDueOn` too, and is then refused when a skip got there first. A repeated skip answers `skipped: false`.
- `DELETE /api/tasks/:id/skip` restores `skipped_from_on` within 24 h, once: completing, undoing a completion or editing the task clears both columns, so the undo is then refused (409).
- A task for two (`tasks.shared`, set when creating or editing (an edit without the field leaves it as it is, so an old client cannot unshare a task), or by `PUT /api/tasks/:id/shared`) is one task with one completion and one history entry: whoever ticks it credits the common pot once (same concurrency guard as any completion), and the completion copies `shared` so toggling the task later never rewrites the past. Model: a boolean, not a participants table. "À deux" means every member of the household, so with more than two members all of them are named. The history and the day list return `participantNames` (all members, oldest first, when shared; the member who ticked otherwise).
- Per-member weekly figures (`weekly.byMember`, `tasksDone` and `points`) credit each participant of a shared completion: the points are split equally (`creditShares` in the domain), the odd points going to whoever ticked it, so the members always add up to what went into the pot. A member who left is no longer a participant of past shared completions.
- The journal's `weekly.byMember` gives each member `tasksDone` and `points` for the week, computed from `task_completions` only (quest bonuses stay in `pointsEarned`); the app sorts and switches between the two.
- Timed bonuses (`boosts`, `/api/boosts`: list active, create, stop). Model: a multiplier (×2 to ×5), a window end (`ends_at`, at most 7 days ahead, starting when it is created) and an optional room scope (null = the whole house). Completing a task inside an active, matching bonus credits `points × multiplier` (`pickBoost` / `boostedPoints` in the domain); bonuses never stack, the highest multiplier wins (ties: the one ending first). The multiplier is read once per completion and written with the completion, so the pot credit, the completion's `points_awarded` and the undo (which removes `points_awarded`) always match, even if the bonus ended or was stopped in between. `GET /api/tasks/today` returns the active `boosts` and, per task, `boostMultiplier` / `boostedPoints`. Stopping a bonus deletes its row (completions only keep the multiplier, no reference).
- The old counter quests (`quests`, `/api/rewards/quests*`) are kept unchanged and keep working (advance, bonus on completion, delete), so no data is lost, and the app still creates them next to the bonuses (cooperative quests and timed bonuses are two separate features).
- A quest advances with `+1` and credits its bonus points when done.
- Redeeming a reward debits the pot with a conditional update (`points_balance >= cost_points`), so the balance never goes negative.
- Only a member can change their own mascot: `PUT /api/household/me/mascot` takes no member id.

## Auth

- Email + password through Better Auth (`better-auth/minimal`, Drizzle adapter on D1, `bearer` plugin). One Better Auth `user` per person; `members.user_id` links that account to exactly one household profile (unique).
- `POST /api/auth/sign-up/email` (name, email, password) creates the account and signs in. `POST /api/auth/sign-in/email` signs in, `POST /api/auth/sign-out` revokes, `GET /api/auth/get-session` reads the session. These are the only Better Auth routes mounted; the standard `account` table is ready for Apple / Google OAuth later.
- A signed-in account with no household creates one (`POST /api/household`) or joins through an invite. Creating a household makes the creator a member and adds the other names as unclaimed profiles.
- Invites are sent from Foyer for an unclaimed member: 7 days, single use, only the SHA-256 of the token stored. `GET /api/invites/:token` describes it, `POST /api/invites/:token/accept` links the signed-in account to the member (optional name + mascot). Accepting deletes the invite atomically, so concurrent requests spend it once. A member who already has an account cannot be invited.
- Session: on the web an HttpOnly cookie (`SameSite=Lax`, `Secure` on HTTPS, plain HTTP-safe in dev) carried with `credentials: 'include'`; no token in `localStorage`. On native `Authorization: Bearer <token>` (the `bearer` plugin turns it back into the session), the token kept in the Keychain / Keystore. Sessions last one year.
- The session token is never readable by web JavaScript: for any non-native `Origin`, `handleAuth` strips the bearer plugin's `set-auth-token` response header and removes every token from the JSON body (`token`, `session.token`), keeping the `Set-Cookie` headers. Only native origins receive the bearer token.
- CSRF: Better Auth origin checks guard `/api/auth/*`, and `csrfGuard` rejects any cookie-authenticated state-changing `/api/*` request whose `Origin`/`Referer` is not a trusted origin (bearer requests are exempt). `trustedOrigins` lists the web origins, `capacitor://localhost`, `https://localhost` and local dev; CORS uses `credentials: true` with explicit origins, never a wildcard.
- 401 means no session, 403 a signed-in account without a household.
- Every query is scoped by `household_id`, resolved from the session's `user.id` through `members.user_id`, never from the request.

## Environments and deployment

| Branch    | Environment | Worker              | D1                     | URL                                                |
| --------- | ----------- | ------------------- | ---------------------- | -------------------------------------------------- |
| `main`    | production  | `homequest`         | `homequest-db`         | https://homequest.kyufondation.workers.dev         |
| `staging` | staging     | `homequest-staging` | `homequest-db-staging` | https://homequest-staging.kyufondation.workers.dev |

- `.github/workflows/deploy.yml` runs on every push to `main` or `staging`: `pnpm verify`, build, D1 migrations, `cf deploy --prebuilt --force`. `--force` is needed in CI because secrets are managed outside the pipeline.
- `cloudflare.config.ts` picks the environment from the mode: `staging` → staging, anything else → production. Build with `pnpm build:staging`, then `cf deploy --prebuilt` deploys the recorded build: `cf deploy --mode` cannot pass the mode to `vite build`.
- Migrating to Better Auth signs everyone out once: the old passkey / passphrase sessions are replaced by email + password accounts. Existing households, members, tasks, quests, rewards and points are preserved, but every `members.user_id` is null after the migration, so nobody can reach their old household until the profiles are re-linked (below).

### Re-linking existing households (one-time, per household)

After the migration there is no in-app path back into an old household: a fresh account has no household (403), and creating an invite requires already being a member. So the creator is re-linked by hand once, then invites the others through the app. Skip this only if a household has no data worth keeping — its creator can just open a new household instead.

1. The creator signs up in the app with the email they want to use. This creates their Better Auth `user` (they land on the create-or-join screen).
2. Find the creator's existing member row and household (read-only):
   `pnpm --filter @homequest/api exec wrangler d1 execute homequest-db --remote --command "SELECT m.id, m.name, h.name AS household FROM members m JOIN households h ON h.id = m.household_id WHERE m.user_id IS NULL;"`
3. Link that member to the new account, by email and member id (the `user_id IS NULL` guard keeps it safe to re-run):
   `pnpm --filter @homequest/api exec wrangler d1 execute homequest-db --remote --command "UPDATE members SET user_id = (SELECT id FROM user WHERE email = 'creator@example.com') WHERE id = 'MEMBER_ID' AND user_id IS NULL;"`
4. The creator now sees their old household (tasks, pot, streak intact) and invites the other members from Foyer; each invitee signs up and accepts the link, which sets their own `members.user_id`.

Run the same commands against `homequest-db-staging` for staging (swap the database name). Do this once per household, after its creator has signed up. Never edit `households`, `tasks`, `quests`, `rewards` or points: only `members.user_id` is set.

## Secrets

- GitHub repository secrets: `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, D1: Edit) and `CLOUDFLARE_ACCOUNT_ID`.
- `BETTER_AUTH_SECRET` is a Cloudflare secret binding, set once per Worker with a different value for each. Deployed Workers throw without it (fail closed).
  `openssl rand -hex 32 | pnpm --filter @homequest/api exec wrangler secret put BETTER_AUTH_SECRET --name homequest` (and `--name homequest-staging`)
- `BETTER_AUTH_URL` is a plain text var set per environment in `cloudflare.config.ts` (the staging / production Worker URL). It defaults to `http://localhost:8787` in dev and tests.
- Local dev reads `.dev.vars` (copy `.dev.vars.example`, needed by `pnpm preview`) and falls back to a dev-only secret if `BETTER_AUTH_SECRET` is missing. Tests use a fixed secret binding.
