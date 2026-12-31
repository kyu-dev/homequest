# HomeQuest API

Cloudflare Worker: Hono, Drizzle ORM on D1 (SQLite), Better Auth for email + password sign-in. It also serves the static build of the app. Commands, boundaries, git and security rules shared by the monorepo are in the [root AGENTS.md](../../AGENTS.md).

## Commands

Run them from the root.

| Command                             | Purpose                                                                 |
| ----------------------------------- | ----------------------------------------------------------------------- |
| `pnpm --filter @homequest/api test` | API tests                                                               |
| `pnpm preview`                      | Serve the production build on http://localhost:8787, pages only         |
| `pnpm db:generate`                  | Generate a SQL migration from the Drizzle schema                        |
| `pnpm db:migrate:local`             | Apply migrations to the local D1                                        |
| `pnpm db:migrate:staging`           | Apply migrations to the staging D1                                      |
| `pnpm db:migrate:remote`            | Apply migrations to the production D1                                   |
| `pnpm build:staging`                | Build the app and `homequest-staging` (`pnpm build` builds `homequest`) |
| `pnpm deploy:staging`               | Build and deploy staging                                                |
| `pnpm run deploy`                   | Build and deploy production                                             |

`pnpm preview` needs `.dev.vars` and trusts the production origin only, so signing up or in answers 403 there: use `pnpm dev` to try the app and `pnpm test:e2e` to check the build.

## Structure

- `src/index.ts` runs the quest clock on the cron trigger, sends `/api/*` to `app.ts`, which mounts the features and exports `AppType`, and anything else to `website.ts`: the static app and the link preview of `/join/:token`.
- A feature (`src/features/<name>/`) holds `routes.ts` (Zod validation and HTTP only) and `service.ts` (rules applied to the database). When it has several jobs, one module per job replaces `service.ts`, named after the job: `tasks/` has `tasks.ts`, `day-plan.ts`, `completions.ts`, `skips.ts` and `streak.ts`.
- Each module has its test next to it (`<module>.test.ts`). Helpers shared by several test files live in `test/`.
- A feature never imports from another one. Share through `packages/domain` or `src/lib`.
- `src/lib/auth.ts` builds a Better Auth instance per request from the D1 binding; `src/middleware` turns its session into the household and member of the request. Better Auth owns `/api/auth/*`, invites live under `/api/invites`.

## Conventions

- Every route validates its params and body with a Zod schema from the domain, through `validate()`.
- Expected failures throw `HTTPException` with a message for the user. Errors are always `{ error: string }`. A message used by several features lives in `src/lib/messages.ts`.
- Bindings reach the code through Hono's `c.env` only.
- Schema changes: edit `src/lib/db/schema.ts`, then run `pnpm db:generate`. Migrations are committed, never hand-edited.

## Tests

- Tests freeze `Date` when time matters, and pass in any order.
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
| `households`         | Name, unique `name_key` (household id, normalized name for legacy ones), `timezone`, `points_balance`, `streak_count`, `last_activity_date`, `quest_pace`, `quests_drawn_until` (last day of the week already drawn). `passphrase_hash` is legacy, kept inert                                                                                             |
| `members`            | Profiles of a household: name, `mascot`, `color`, unique `user_id` linking the Better Auth account (null until claimed). `avatar_emoji` is unused since the mascots                                                                                                                                                                                       |
| `invites`            | SHA-256 of a single-use token for one member, deleted when used                                                                                                                                                                                                                                                                                           |
| `tasks`              | Title, room, emoji, points (fixed by the effort level: 5, 10, 20 or 30), `recurrence_type` (`once` \| `every_n_days` \| `weekly_days` \| `monthly`), `recurrence_interval`, `recurrence_days_json` (0 = Sunday … 6 = Saturday), `next_due_on`, `active`, `shared`, `skipped_from_on` + `skipped_at` (last skip, for its undo), `deleted_at` (soft delete) |
| `task_completions`   | Who did what and when; `completed_on` (local day), `previous_due_on` (for undo) , `shared` (snapshot of the task when it was done) and `quest_id` (the quest it counted for)                                                                                                                                                                              |
| `skip_days`          | `household_id` + `day` (composite key): local days on which a task of the household was skipped; neutral for the streak                                                                                                                                                                                                                                   |
| `quests`             | Surprise quests: `kind`, optional `room`, `target_count`, `bonus_points`, `status` (`active` \| `completed`), `created_at` (start) and `ends_at`. `current_count` and `description` only serve the quests from before the surprises                                                                                                                       |
| `quest_slots`        | `household_id` + `day` (composite key): quests planned and still secret, with `starts_at` and `ends_by`                                                                                                                                                                                                                                                   |
| `rewards`            | Custom rewards with `cost_points`; at most one `pinned`, `deleted_at` (soft delete). `description` is no longer read or written                                                                                                                                                                                                                           |
| `reward_redemptions` | Unlocked rewards and points spent                                                                                                                                                                                                                                                                                                                         |

The `passkeys` table and `households.passphrase_hash` are kept in the schema but no longer read or written: dropping them would risk a destructive rebuild of `households` on D1, so the legacy storage stays inert instead. `icon_emoji` (tasks, quests, rewards) holds an object name from `packages/domain/src/icons.ts`. Rows from the MVP hold an emoji.

## Business rules

### One tap counts once

- The app sends what it last saw, and nothing moves when someone else was faster: `lastCompletionId` to complete a task and `seenDueOn` to skip it. A reward is redeemed once, so a repeated request changes nothing. A double tap, a network retry or two members tapping together count once.
- Every movement of points is one D1 batch whose statements depend on the first one, never a read followed by a write.

### Completing a task

- Points come from four effort levels: Rapide (5), Moyen (10), Long (20), Corvée (30). Any other value is refused.
- A completion credits the pot and moves `next_due_on`: `every_n_days` → completion day + N, `weekly_days` → next chosen weekday, `monthly` → same day next month (clamped), `once` → the task becomes inactive.
- Completing can also send `seenDueOn`: it is then refused when a skip got there first.

### Undoing a completion

- Only the latest completion of a task, within 24 h. It removes the points, restores `previous_due_on` and reactivates the task.
- Refused (409) when the pot no longer holds the points: they were spent, and undoing would make the reward free.
- On a deleted task it removes the completion and its points, and the task stays deleted.

### Skipping an occurrence

- Only an active recurring task that is due (`next_due_on <= today`). `next_due_on` moves as if the task were done today. No points, no history entry.
- The previous date stays in `skipped_from_on`, with `skipped_at`, so the skip can be undone once within 24 h. Completing, undoing a completion or editing the task clears both columns, and the undo is then refused (409).
- The local day goes into `skip_days`, which the streak reads. Undoing the skip releases the day, unless another task is still skipped that day.

### Streak

- Counts the days with at least one completion. A day with only a skip is neutral: it neither adds to the streak nor cuts it.
- Shown as 0 once a full day is missed. Each completion, skip and undo recomputes it, so a retry repairs a streak left behind by an interrupted request.

### Tasks for two

- `tasks.shared` means every member of the household takes part. It is still one task, one completion and one credit, whoever ticks it.
- The completion copies `shared`, so changing the task later never rewrites the past.
- Editing a task without sending `shared` leaves it as it is, so an old client cannot unshare it.
- Weekly figures split the points equally between the members (`creditShares`), odd points going to whoever ticked it, so the members add up to what the pot received. A member who left no longer counts.

### Surprise quests

- A quest is a challenge for the whole household, with a time limit: a number of tasks (`count`), every task of a room (`room`), a task from each member with an account (`everyone`) or the overdue ones (`late`). One at a time, at most one a day.
- `quest_pace` sets how many come each week: `off` (0), `calm` (2), `normal` (4, the default) or `full` (7). A change redraws the week from tomorrow. `off` also cancels the quest planned today, never the one in progress.
- A cron trigger runs `quests/clock.ts` every 15 minutes. On the first run of a household's week it draws the days and times into `quest_slots`, spread over the week. No route ever returns them: they are the surprise.
- Starts are drawn on a quarter of an hour, between 17:30 and 20:00 on weekdays and between 10:00 and 18:00 at the weekend, in the household timezone. A quest lasts 1 h 30 to 3 h and ends by 21:30.
- At its time a quest starts only when at least two tasks are due and an hour is left. Otherwise it moves to a later free day of the week, or is dropped.
- Each completion that counts stores `quest_id`: the task was due, existed when the quest started, and matches its room or lateness. Progress is counted from those rows, never stored. The same task, or the same member for `everyone`, counts once.
- The completion that reaches the target credits the bonus (5 points, plus 5 per task) in its own batch, so it is given once. An unfinished quest costs nothing.
- Undoing a completion takes the bonus back when the target is no longer reached, and reopens the quest until its end. It is refused when the pot no longer holds both.
- Skipping, pausing or deleting a task of a quest in progress does not lower its target: a room quest can then no longer be won, which costs nothing.
- Quests from before the surprises have no `kind`: the completed ones stay in the journal, the others are no longer shown.
- In the database `task_completions.quest_id` has no `ON DELETE` rule, whatever `schema.ts` says: never delete a quest that has completions.

### Rewards

- A reward debits the pot only when it holds enough points, so the pot never goes negative.
- Unlocking a reward soft deletes it in the same batch: it leaves the lists and the pin, and stays in the journal.
- At most one reward is pinned.
- `GET /api/rewards` still sends an empty `completedQuests`: an app left open since before the surprise quests crashes without it. Remove it once everyone has reloaded.

### Deleting

- Tasks and rewards are soft deleted (`deleted_at`): they leave every list and answer 404, while completions, redemptions, points, streak and history stay. Deleting twice answers 404.

### Members

- Only a member can change their own mascot: `PUT /api/household/me/mascot` takes no member id.
- An account belongs to one household at most: a second one is refused (409), even with two requests at the same moment.

## Auth

- Email + password through Better Auth (`better-auth/minimal`, Drizzle adapter on D1, `bearer` plugin). One Better Auth `user` per person; `members.user_id` links that account to exactly one household profile (unique).
- `POST /api/auth/sign-up/email` (name, email, password) creates the account and signs in. `POST /api/auth/sign-in/email` signs in, `POST /api/auth/sign-out` revokes, `GET /api/auth/get-session` reads the session. These are the only Better Auth routes mounted; the standard `account` table is ready for Apple / Google OAuth later.
- A signed-in account with no household creates one (`POST /api/household`) or joins through an invite. Creating a household makes the creator a member and adds the other names as unclaimed profiles.
- Invites are sent from Foyer for an unclaimed member: 7 days, single use, only the SHA-256 of the token stored. `GET /api/invites/:token` describes it, `POST /api/invites/:token/accept` links the signed-in account to the member (optional name + mascot). Accepting deletes the invite atomically, so concurrent requests spend it once. A member who already has an account cannot be invited.
- Session: on the web an HttpOnly cookie (`SameSite=Lax`, `Secure` on HTTPS, plain HTTP-safe in dev) carried with `credentials: 'include'`; no token in `localStorage`. On native `Authorization: Bearer <token>` (the `bearer` plugin turns it back into the session), the token kept in the Keychain / Keystore. Sessions last one year.
- The session token is never readable by web JavaScript: for any non-native `Origin`, `hideWebSecrets` strips the bearer plugin's `set-auth-token` response header and removes every token from the JSON body (`token`, `session.token`), keeping the `Set-Cookie` headers. Only native origins receive the bearer token.
- CSRF: Better Auth origin checks guard `/api/auth/*`, and `csrfGuard` rejects any cookie-authenticated state-changing `/api/*` request whose `Origin`/`Referer` is not a trusted origin (bearer requests are exempt). `trustedOrigins` lists the web origins, `capacitor://localhost`, `https://localhost` and local dev; CORS uses `credentials: true` with explicit origins, never a wildcard.
- 401 means no session, 403 a signed-in account without a household.
- Every query is scoped by `household_id`, resolved from the session's `user.id` through `members.user_id`, never from the request.

## Environments and deployment

| Branch    | Environment | Worker              | D1                     | URL                                                |
| --------- | ----------- | ------------------- | ---------------------- | -------------------------------------------------- |
| `main`    | production  | `homequest`         | `homequest-db`         | https://homequest.kyufondation.workers.dev         |
| `staging` | staging     | `homequest-staging` | `homequest-db-staging` | https://homequest-staging.kyufondation.workers.dev |

- `.github/workflows/deploy.yml` runs on every push to `main` or `staging`: `pnpm verify`, the end-to-end journeys, build, D1 migrations, `cf deploy --prebuilt --force`. `--force` is needed in CI because secrets are managed outside the pipeline.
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
