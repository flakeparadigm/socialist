# Epic 1 Context: A secure, deployable SociaList the Admin can sign in to

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Stand up the greenfield SociaList foundation so a deployer can run one container, apply migrations with `migrate`, bootstrap the first Admin with `create-admin`, and sign in to an installable PWA. This is the only technical-first epic: it puts in place every security and quality rail that later epics rely on. That means the CI gate with enforced module boundaries, the MariaDB test harness, the GraphQL transport and error contract, Better-Auth locked to an endpoint allowlist, the viewer-scoped policy/data chokepoint, the web shell and theme, and the SSRF-safe fetch. It also settles the six verify-at-scaffold open items (OI-1 to OI-6), so later stories build on proven mechanisms rather than assumptions.

## Stories

- Story 1.1: Monorepo scaffold with the CI quality gate
- Story 1.2: The server boots in a container with validated config, strict headers and a health check
- Story 1.3: MariaDB test harness
- Story 1.4: GraphQL transport and error contract
- Story 1.5: Better-Auth with the endpoint allowlist and the restricted admin role
- Story 1.6: Viewer-scoped policy and data chokepoint
- Story 1.7: `create-admin` bootstraps the first Admin
- Story 1.8: Sign in, sign out and sliding sessions
- Story 1.9: Web app scaffold with the theme, routing and the shared 404
- Story 1.10: Production SPA serving and the Playwright harness
- Story 1.11: Sign-in page and the auth client
- Story 1.12: Signed-in app shell with the top bar and sign-out
- Story 1.13: Toasts, skeletons and the load-error state
- Story 1.14: Installable PWA
- Story 1.15: `safeFetch` and the SSRF standing suite
- Story 1.16: Resource baseline on the target box

## Requirements & Constraints

- **Admin bootstrap:** The first Admin is created only by a one-time server command. No page or request can create or promote an Admin, including an Admin's own requests. Sign-up stays impossible (shared 404) until Invites arrive in Epic 3.
- **Auth:** Users sign in with username and password and can sign out. Every page and action except sign-in (and later sign-up) needs a session. Sessions slide: they expire after 30 days of inactivity and any request extends them. A User is never asked for a password just to add an Item.
- **Throttling:** The app itself slows repeated failed sign-ins (429), not the proxy. It uses the real client IP, and trusts `X-Forwarded-For` only from configured trusted proxies.
- **Authorization:** Every read and write is authorized on the server. Unknown and inaccessible resources return a byte-identical not-found.
- **Passwords:** Stored only as salted slow hashes and never logged. Logs redact cookies, auth headers and reset payloads, and record paths without query strings.
- **Transport and headers:** HTTPS only, with an exact strict CSP and standard secure headers. No third-party requests, analytics or trackers. All fonts, icons and illustrations are self-hosted.
- **Inert content:** User text never executes. `dangerouslySetInnerHTML` is banned.
- **SSRF:** Outbound fetches can't reach loopback, private, link-local, metadata or IPv6-mapped addresses, whether directly, through DNS (including rebinding) or through redirects. Fetches are capped in time and size.
- **Browsers:** Current and previous majors of Safari, Chrome and Firefox (desktop and mobile). No offline use beyond installing. Installable PWA with no in-app install prompt.
- **Footprint:** One container on 1 vCPU / 1.5 GB, for 10–50 Users. Memory must be measured and recorded.
- **Freshness:** Other Users' changes appear on page load. There is no live push.
- **Quality gate:** At least 80% line coverage for server `policy/`, `data/` and `services/`.

## Technical Decisions

- **Stack (pinned):** pnpm monorepo (`apps/web`, `apps/server`, `packages/shared`, `docker/`) on Node 26, TS 7, React 19.3, Vite 8, Relay 21, TanStack Router 1.171 (file-based), Mantine 9.9, Hono 5.0, Yoga 6.2 plus graphql-armor, Better-Auth 1.7 (username and admin plugins), Prisma 7.10.1 exact, MariaDB 12.3, guarded-fetch 0.3.0 exact, sharp 0.35, Pino 10.4, Vitest 5.1, Playwright 1.66, Oxlint and Oxfmt. pnpm `allowBuilds` covers only `sharp`, `re2` and `@prisma/engines`.
- **Module boundaries:** The server import table is enforced one-to-one by the Oxlint boundary config. Only `data/**` imports Prisma (`auth/` goes through Better-Auth's adapter), and only `data.tx(fn)` opens transactions. `data/system/**` holds the only viewer-less code (onboarding, admin stats, CLI support). Only `fetch/` makes outbound HTTP, and `policy`, `fetch` and `media` import nothing beyond `core`. `apps/web` never imports `apps/server`, and its order is `routes → features → relay, ui, theme`. `core/` (config, logger, clock, ids, clientIp, errors) and `packages/shared` are importable everywhere.
- **Policy chokepoint:** `visibleLists(viewer)` admits the Owner, plus a Friend of the Owner who is on the access list of a shared List. Builders take a non-null Viewer and never branch on role. Code outside `data/` gets view objects, never Prisma rows. `data/friendship` is the one helper for pair keys.
- **Schema in this epic:** Better-Auth tables (app columns as `additionalFields` with `input: false`), `List` (visibility enum `PRIVATE | SHARED_LIMITED | SHARED_OPEN`, default `PRIVATE`), `ListAccess`, and `Friendship` with `userAId < userBId` (a `CHECK` plus a unique index). Every ID comes from `core/ids` (random, at least 128 bits). Times are UTC `DATETIME(3)`. The DB collation is case-sensitive or binary, so case-insensitive lookups lowercase.
- **Onboarding:** `onboarding.ensure(userId)` is idempotent. It holds the User row lock and creates the first private List, `firstListId`, `onboardedAt` and, when present, the inviter Friendship. It runs from `create-admin` and on session resolve when `onboardedAt` is null.
- **GraphQL:** Requests are POST JSON only (405 for the wrong method, 415 for the wrong content type). Multipart, batching and prod introspection are off, CSRF prevention is on, and armor limits are 15 aliases, depth 10 and 2000 tokens. The only error codes are `UNAUTHENTICATED`, `NOT_FOUND` and `INTERNAL`, and `extensions` carry only `code`. Every response has `extensions.viewerId`. Signed out, only `inviteIsValid` is allowed. The SDL lives in `packages/shared/schema` and is the single input to resolver codegen and the Relay compiler, both drift-checked in CI. `policy/fields.ts` gives every field exactly one audience (`PARENT`, `OWNER`, `SELF`, `ADMIN`, `VIEWER`), and CI checks it in both directions. `node(id)` returns null for unregistered types. `Viewer` has no `id`, and `User` exposes no email or role.
- **Better-Auth:** Uses the Prisma mysql adapter with `transaction: true`, `baseURL` and `trustedOrigins` set to `PUBLIC_BASE_URL`, and username limits 1–32 with a minimum password length of 10 (both from `packages/shared`). Only three endpoints are reachable: `POST sign-in/username`, `sign-up/email` and `sign-out`. Everything else, and any path with `%`, `//`, `..`, a trailing `/` or uppercase, gets the shared 404. Allowed requests are rebuilt from `PUBLIC_BASE_URL` with only the `cookie`, `content-type` and `origin` headers. The `admin` role grants only user list/get/set-password/delete and session revoke. `adminUserIds` is never set. The session cookie is HttpOnly, Secure and Lax, with a 30-day expiry, a 1-day `updateAge` and no cookie cache. Refreshed `Set-Cookie` headers are forwarded. Rate limiting is DB-backed.
- **create-admin:** A bootstrap marker in `auth/signupContext` that only `cli/` may set (lint-guarded), accepted only while no Admin exists. `user.create.before` throws for any other creation path.
- **Deployment:** One multi-stage image (musl or jemalloc, heap cap), built in CI for `linux/amd64` (the deploy target), from a Dockerfile that stays multi-arch-capable. Hono serves the SPA, `/graphql`, `/api/auth/*`, `/media/*` and `/healthz` (DB ping, 200 or 503) from one origin. Startup validates `DATABASE_URL`, `BETTER_AUTH_SECRET`, `PUBLIC_BASE_URL`, `TRUSTED_PROXIES`, `MEDIA_DIR` and `PORT`, and exits naming the bad key. `migrate` is separate and forward-only. SIGTERM drains requests, and the pool is about 5 connections. Docker Compose runs MariaDB for dev and tests. In dev, a Vite proxy forwards requests, and no environment uses CORS.
- **CSP (exact):** `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`.
- **Client data:** The `viewer` query is the only auth state. `features/auth/api.ts` is the only caller of `/api/auth/*` (plain `fetch`, never `better-auth/client`). Each auth change creates a new Relay Environment and broadcasts on `BroadcastChannel("sl-auth")`. A viewerId mismatch or `UNAUTHENTICATED` sends the User to sign-in with a `redirect` that passes `safeRedirect`. Routes load `network-only` through `loadQuery` (preload on intent, stale time 0, refs disposed), and the shell refetches on every navigation.
- **Service worker:** `autoUpdate`, static precache only, with `/graphql`, `/api/*`, `/media/*` and `/healthz` denylisted and never runtime-cached.
- **safeFetch:** Wraps guarded-fetch with connect-time address checks, up to 5 redirects each re-checked, a deadline of about 8 s covering the body, a streamed body cap and a content-type allowlist (`text/html` or `image/*`).
- **Test tiers:** MariaDB is used only where the logic is SQL (constraints, locks and races, collation, authz, sign-up tx). Each run gets one DB and each worker its own database. Everything else is DB-free. `core/clock` is the only source of "now". Test-only seed factories and personas live outside `apps/server/src` and never ship. Race tests force the interleaving with row-lock helpers. Each new type or field gets tests before its resolver: `node(id)` from a stranger, ID guessing, no session and field audience. The standing suites introduced here are admin escalation, sliding session, proxy spoof and safeFetch SSRF.
- **Open items settled here:** OI-1 is the shared Better-Auth transaction, proven by a forced `linkAccount` failure in `create-admin`. The fallback is `claimedAt` plus a 5-minute release. OI-2 is the Friendship `CHECK` with cascading FKs, with pair order enforced in `data/friendship` as the fallback. OI-3 is guarded-fetch body and deadline handling. OI-4 is Relay, Vitest and TanStack `loadQuery` disposal. OI-5 is RSS on the target box. OI-6 is whether Oxfmt formats `.graphql` natively or excludes it.

## UX & Interaction Patterns

- **Theme:** One Mantine theme module. Custom orange (primary, shade 5), gold, blue and warm gray/dark arrays. Self-hosted Nunito variable font, `sm` text and radius, and `defaultColorScheme: 'auto'` with no toggle and no `ColorSchemeScript`. `--sl-*` role variables come from `cssVariablesResolver`, and components never use raw hex. Includes a custom focus ring, the bordeaux label on filled orange, a danger variant, and hover gated on `(hover: hover)`. Motion is CSS only, under one global reduced-motion rule. Icons come only from Phosphor.
- **Top bar:** Sticky and orange in both modes, with the wordmark linking to `/` and an avatar menu (Account hidden until Epic 5, then Sign out with no confirmation). It re-scopes the focus ring and hover overlay. Nav slots and Add item arrive with later epics. Signed-out pages show the wordmark only.
- **Sign-in:** Username, password and "Sign in" with a loading state. One general error keeps the username and clears the password. The rate-limit copy shows no attempt count. A forgotten-password line points to the Admin.
- **Feedback primitives:** A single `showToast()` (`role: 'status'`, blue for success, cherry for errors, optional Undo). Skeletons sit inside real card frames shaped like the page, with no page spinners. The load-error state keeps the top bar and static titles and offers "Try again". `EmptyState` has an illustrated variant and an inline one. Cards have a 1px border, a bordeaux-tinted shadow and a 4px radius, and stacks space with a `padding-bottom` wrapper, not `gap`.
- **Shared 404:** Used for every not-found or not-allowed case. It shows the M9 copy and illustration, with a CTA to Sign in or Back to your lists.
- **Copy:** All toast, empty-state and error strings (S1–S22, E1–E9, M1–M9) come verbatim from one copy module. The voice is silly and clear. Deletes, declines and removals carry no emoji, and copy never counts at people.
- **Illustrations and icons:** Generated SVG placeholders with flat palette fills and a white sticker outline, showing cats and monkeys with a party theme. App icons show the "Socia"/"List" wordmark in bordeaux on orange, as PNG or outlined SVG.
- **Accessibility:** WCAG 2.2 AA where feasible, with a visible focus ring everywhere. Targets are at least 24 px (40 px on touch). The app works at 320 px width and 200% zoom. The content column is centred from `sm` up.

## Cross-Story Dependencies

- Story 1.1 (CI and boundaries) comes before everything. Story 1.3 (harness, `core/clock`, seed factories) is needed by every DB test in 1.5–1.8 and by Playwright seeding in 1.10.
- Stories 1.4 and 1.5 come before 1.8. Story 1.6 (`onboarding.ensure`) comes before 1.7 and 1.8.
- Story 1.7 settles OI-1, and Epic 3's Invite sign-up transaction (Story 3.5) reuses that mechanism. The sign-up endpoint stays 404 until Epic 3, and `inviteIsValid` arrives in Story 3.4.
- Story 1.9 comes before the web stories 1.11–1.14. Story 1.10 (Playwright on the real stack) is needed by the end-to-end checks in 1.11, 1.12 and 1.14. Story 1.13 replaces the 404 placeholder from 1.9 with the M9 illustration.
- `node(id)` types and top-bar nav slots are wired by the later epics that add them. Story 1.12's `/` placeholder is replaced in Story 2.2.
- Story 1.15's `safeFetch` is consumed by link previews in Epic 8. If Epic 8 is cut, it stays as a tested, unused module. Story 1.16's memory baseline is re-measured in Epic 8.
