# HomeQuest app

SvelteKit 3 and Svelte 5 as a static SPA, Tailwind CSS 4, Capacitor 9, typed client with `hono/client`. The same build ships to the web, iOS and Android. Commands, boundaries, git and security rules shared by the monorepo are in the [root AGENTS.md](../../AGENTS.md).

## Commands

Run them from the root.

- `pnpm dev`: app on http://localhost:5173, brand board at `/ui-kit` (left out of production builds)
- `pnpm --filter @homequest/mobile test`: app tests
- `pnpm --filter @homequest/mobile native:sync`: build against the production API and copy into the native projects
- `pnpm --filter @homequest/mobile native:sync:staging`: same against staging

`VITE_API_ORIGIN` is empty on the web, where the app and the API share the same origin.

## Boundaries inside `src/lib`

- `brand/`: visual identity (tokens, mascots, icons). Imports only the domain.
- `ui/`: UI kit, props in and events out. Imports `brand/` and pure types, never `api/`, `native/` or `components/`.
- `components/`: app blocks built with `ui/`.
- `api/`: typed client, session token, account ceremonies, `createAction`. The only place that knows the Worker, and only through the `AppType` type.
- `native/`: thin facade over Capacitor, each with a web fallback. The only place that imports Capacitor and its plugins; it knows nothing about the API or the screens.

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
- No emojis in the UI: `ItemIcon` for stored icons, `ObjectIcon` and `Glyph` elsewhere. Objects are drawn in `brand/icons/objects.ts`. For rows from the MVP that hold an emoji, `toObjectName()` maps the known ones and `ItemIcon` renders the others as is.
- Mobile-first: safe areas, touch targets.

## Mascot and app icon

- Each member picks a mascot: it is their avatar, and it sets the app colours and the app icon.
- Native: `lib/native/app-icon.ts` switches to the alternate icon named after the mascot.
- Web: favicon, `apple-touch-icon` and `/manifests/<mascot>.webmanifest` follow the mascot. An icon already on a home screen keeps the mascot it was added with.
- The last mascot is kept in `localStorage` (`hq_mascot`) so the first paint has the right colours.

## Session and passkeys

- The Bearer token is kept in the Keychain or Keystore, and in `localStorage` on the web.
- 401 means no session: the app goes to `/welcome`. 403 means a legacy session without a profile: it goes to `/welcome/profile`.
- Keep a single `fetch` before the passkey prompt: Safari ties it to the tap.

## Tests

Tests run `lib/api` against a fake `fetch` and `localStorage`, the only two things replaced.

## Native apps

The iOS and Android projects are not in the repo yet: run `pnpm exec cap add ios` and `pnpm exec cap add android` in `apps/mobile`, then commit them.

Before the first store build:

- [ ] Passkeys on iOS: serve `/.well-known/apple-app-site-association` with `webcredentials` and the Apple team id, and add the associated domain.
- [ ] Passkeys on Android: serve `/.well-known/assetlinks.json`, and add the `android:apk-key-hash:…` origin of the signing key to `relyingParty()` in `apps/api/src/lib/origins.ts`.
- [ ] Icons: add one alternate icon per mascot, named after it, to both native projects.
