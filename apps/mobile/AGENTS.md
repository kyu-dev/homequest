# HomeQuest app

SvelteKit 3 and Svelte 5 as a static SPA, Tailwind CSS 4, typed client with `hono/client`. It is distributed as a PWA, served by the Cloudflare Worker of the API. Commands, boundaries, git and security rules shared by the monorepo are in the [root AGENTS.md](../../AGENTS.md).

## Commands

Run them from the root.

- `pnpm dev`: app on http://localhost:5173, brand board at `/ui-kit` (left out of production builds)
- `pnpm --filter @homequest/mobile test`: app tests

`VITE_API_ORIGIN` is empty on the web, where the app and the API share the same origin.

## Boundaries inside `src/lib`

- `brand/`: visual identity (tokens, mascots, icons). Imports only the domain.
- `ui/`: UI kit, props in and events out. Imports `brand/` and pure types, never `api/`, `device/` or `components/`.
- `components/` holds screen state and app blocks built with `ui/`. `task-gestures.svelte.ts` (home) and `pot-actions.svelte.ts` (pot) handle server actions. The home page uses `createTimed` from `timed.svelte.ts` for the toast and mascot cheer, each with its own timer. `today.ts` provides the wording of the day. A `+page.svelte` only assembles them.
- `api/`: typed client, session (HttpOnly cookie), account flows (sign-up, sign-in, sign-out, household, invites), `createAction`. The only place that knows the Worker, and only through the `AppType` type.
- `device/`: thin facade over browser APIs: `share.ts` (Web Share API, `canShare()` guards it) and `haptics.ts` (`navigator.vibrate`, a no-op where unavailable). It knows nothing about the API or the screens.
- TODO: local reminders degrade to nothing for now. Web Push notifications come in a later batch.

## Svelte

- Runes only (`$state`, `$derived`, `$props`, `$effect`), no legacy stores or `export let`.
- Use declaration tags (`{const x = $derived(...)}`) instead of `{@const}`.
- SvelteKit 3 has no `svelte.config.js`: framework options live in `vite.config.ts`.
- Import from `src/lib` with `#lib/` and an explicit extension.
- `+page.ts` loads use `load()` from `lib/api/client.ts`. Changes use `send()` inside `createAction()` or `SubmitForm`, then `refreshAll()` or `goto(url, { refreshAll: true })`.

## Look and feel

- Cute, cozy Duolingo-like style led by five animated mascots: light and dark modes, 3D tap buttons, playful micro-animations.
- Brand tokens live in `src/lib/brand/brand.css`. Fonts: Gabarito (display) and Figtree (body).
- UI kit: interactive elements have a thick bottom edge, read-only ones are flat. Text on `--hero-500` uses `--on-hero` and stays above WCAG AA (4.5:1).
- No emojis in the UI: `ItemIcon` for stored icons, `ObjectIcon` and `Glyph` elsewhere. Objects are drawn in `brand/icons/objects.ts` (66 of them: rooms, cleaning, laundry, dishes, children, plants, pets, shopping, DIY, admin); the task picker groups them through `TASK_ICON_GROUPS` in the domain catalog. Adding one means adding its name to `packages/domain/src/icons.ts` and its drawing here (the `Record<ObjectName, …>` type enforces it). For rows from the MVP that hold an emoji, `toObjectName()` maps the known ones and `ItemIcon` renders the others as is.
- One choice among several looks the same everywhere (`Chip`, `Segmented`, the menu): `--hero-soft` fill, `--hero-text` text, and `--hero-line` for the outline and edge when there is one. The solid `--hero-500` is for on / off (`Check`, `Switch`, `DayPicker`) and main actions.
- Keep motion simple and short: a selection fades to its colour, or slides inside its own track (`Segmented`). Nothing moves out of its container or shifts its neighbours: `--spring` overshoots, so it is only for things that stand alone (check, mascot picker); use `--settle` inside a track.
- `Segmented` labels are one short word or number, with an optional one-word hint below: four options must fit a 360 px phone with large text, without wrapping.
- Mobile-first: safe areas, touch targets.
- Page gutters are `16px`, not `1rem`, because the text size is a user setting. A row that bleeds to the edge uses `.scroller`, never a Tailwind negative margin: on a phone, one row that is too wide widens the page and pushes the bottom menu down.

## Wide screens

- From 768px the bottom menu becomes a side rail and screens get two columns; from 1024px the rail also shows the logo and labels beside the icons. Below 768px nothing changes.
- A screen gets the full width with `app-screen wide`, and splits with `.columns` > `.column` (written in phone order: the first column, then the second). A list of cards uses `stack cards`, which adds columns when they fit. Forms keep `app-screen` alone: one centred column.
- `--sidebar` is the width of the rail, `0px` on a phone. Anything `position: fixed` starts from it.

## Home gestures

- Task rows on the home screen are `ui/SwipeRow`: swipe right = skip the occurrence (calm `hero-soft` panel, moon glyph, toast with "Annuler" that restores it), swipe left = toggle "à deux" (sunny panel, toast with "Annuler"), tap on the check = tick, tap on the rest of the row = open the actions sheet. A skip is never styled like a deletion. Rows that cannot be skipped (one-off or not yet due) have no right panel.
- A row sinks when pressed and comes back up as soon as it slides (`--press-depth`), so it stays level with the panel behind it.
- Pointer events only, no dependency. `touch-action: pan-y` leaves vertical scrolling to the browser, and `ui/swipe.ts` (`decideAxis`, `pull`, `settle`) only locks a clearly horizontal move, so a scroll never swipes. `ui/swipe-gesture.svelte.ts` follows one press from start to end: swipe, long press, and the click to swallow right after either.
- A failed action tells it in the toast, always on screen, never in a notice at the top of the list. While a row is saved it is disabled, and only a tick shows as ticked.
- Nothing is swipe-only: the sheet (skip, share, open the task) is the main path and the swipes are shortcuts. The row is a real button for keyboards and assistive tech, and a long press or right click opens the same sheet.

## Surprise quests

- The home shows the open quest above the tasks (`SurpriseQuest`): goal, bonus, progress and time left, then "Quête réussie" until its end. Tasks that count carry a trophy on their drawing.
- Quests advance only by ticking tasks. Winning opens the `CelebrationOverlay`, also used for rewards.
- "Quêtes surprises" in Foyer sets how many come each week. Planned quests are never sent to the app.

## Journal

The weekly card has a segmented switch between "Tâches faites" and "Points gagnés" per member, bars sorted from the biggest contributor down (ties by name). Display only: both figures come from `weekly.byMember`, computed from `task_completions`.

## Mascot and app icon

- Each member picks a mascot: it is their avatar, and it sets the app colours and the app icon.
- Favicon, `apple-touch-icon` and `/manifests/<mascot>.webmanifest` follow the mascot. An icon already on a home screen keeps the mascot it was added with.
- The last mascot is kept in `localStorage` (`hq_mascot`) so the first paint has the right colours.

## Session and account

- Email + password through Better Auth. On the web the session is an HttpOnly cookie (`SameSite=Lax`, `Secure` on HTTPS): every request uses `credentials: 'include'`, no token is stored in `localStorage` and no `Authorization` header is sent. The API sends no token the app could read.
- `hasSession()` asks `get-session`, which reads the cookie.
- 401 means no session: the app goes to `/welcome` (sign up / sign in). 403 means a signed-in account without a household: it goes to `/welcome/household` (create or join).
- Sign-out revokes the session on the server. On the web a failed sign-out (network or server error) is surfaced and does not navigate away — only the server can clear the HttpOnly cookie, so the user must not be shown as logged out.
- An invite link `/join/[token]` is preserved through sign-up / sign-in: the join page authenticates first, then accepts the invite.

## Tests

- Unit tests cover the logic outside the markup: client, session, actions, form values, wording, gestures and the loads that decide a redirect. They sit next to the module, except those of `ui/`, which stay in `lib/` because `ui/` may only import `brand/`.
- Tests run `lib/api` against a fake `fetch`. The tests stub `localStorage` to prove no auth token is ever persisted and that requests use `credentials: 'include'` without a bearer header.
- Screens are covered by the journeys of `apps/e2e` (`pnpm test:e2e`), in a real browser on the real API. A new user journey gets one.
