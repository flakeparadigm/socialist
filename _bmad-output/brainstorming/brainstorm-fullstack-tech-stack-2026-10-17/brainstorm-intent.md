# Intent: Full-stack TypeScript tech stack for a social list-sharing app

Source: brainstorming session 2026-10-17 (complete). Companion: [api-authz-test-checklist.md](./api-authz-test-checklist.md) (GraphQL authz test checklist: node lookups, nested data, field-level access, ID guessing, no session).

## Decided stack

| Area | Choice | Why |
| --- | --- | --- |
| Package manager | pnpm | Fast, strict deps, `packageManager` pin, frozen lockfile in Docker |
| Runtime | Node | Deno/Bun not wanted; best fit for Relay and Better Auth docs |
| Build / dev server | Vite | Default for new React SPAs; User open to learning it |
| Unit test runner | Vitest + React Testing Library | Vite-native; RTL works unchanged; can also run backend tests |
| React / data | React + Relay | Already known by User |
| Routing | TanStack Router | Typed params and loader data; loadQuery/usePreloadedQuery pattern for Relay |
| UI library | Mantine (final) | Polished out of the box, no Tailwind, broad companion packages (Notifications, NavigationProgress) |
| Schema style | SDL-first | Schema is the shared contract; enables parallel frontend/backend work |
| GraphQL server + HTTP | GraphQL Yoga on Hono | Fetch-native, one-line Better Auth mount, small boilerplate |
| Logging | Pino | Structured JSON to stdout, redaction; used in Hono docs examples |
| Auth | Better Auth (in own backend) | Passkey + password fallback; magic link optional later; no separate identity service |
| Database / ORM | MariaDB + Prisma | User already runs MariaDB; Drizzle lacks MariaDB support; ORM hiding SQL accepted |
| Lint / format | Oxlint + Oxfmt | Same vendor as Vite; Oxfmt formats GraphQL natively (Relay compiler remains the GraphQL validator) |
| Browser e2e | Playwright | Most recent and popular choice; keep browser tests few |
| Unit mocking | Relay mock environment | No network or browser needed; light, agent-friendly |
| Authz testing | API-level tests against real backend, multiple user sessions | Frontend can't show data the backend doesn't return; fast, no browser |
| Packaging / deployment | Single Docker image: Hono serves SPA static + API, behind Traefik | Contract = one app image + env vars; DB is the consumer's job; no nginx; test-only MariaDB compose lives in this repo |

## Context and constraints

- Social list-building app: users add things to their friends' lists. Solo hobby/learning project for friends, no scale intent.
- Server: 1 vCPU, 1.5GB RAM, shared with other Docker apps and behind Traefik (handles TLS, rate limiting, security headers). Builds and tests run elsewhere (dev machine; image pushed to a registry; multi-arch buildx if arch differs, server arch unconfirmed).
- Self-hosted via Docker. Stack must be easy for User to learn and for AI agents to work in. Client-side SPA only (no SSR); single repo; realtime = refresh-on-load for now (backend must not preclude subscriptions).
- Same-origin deployment (SPA, `/graphql`, `/api/auth` on one domain) avoids CORS and eases passkey/cookie setup.

## Key principles

- Pick the simplest option for the situation; fewest moving parts (single container, in-process auth, no identity service, SDL as one auditable contract).
- Security of friends' data comes first: authz must be verified at the API.
- Three testing layers: (1) Relay-mock unit tests; (2) network-stubbed UI e2e for non-auth flows; (3) real-stack API-level authz tests plus a few real-stack browser auth tests.
- Scaffold spine: authz test checklist + SDL contract + test-only compose, so every fork starts with a security harness.
- App configured via env vars (DB URL, auth secret, public base URL, trusted proxy). Run Prisma migrations as a separate step, not inside the running app. Password hashing is CPU-heavy on 1 vCPU.

## Next steps

1. Build a featureless scaffold first (lean: `create-vite` react-ts template or `create-tsrouter-app` without Tailwind; add Relay and Mantine manually; delete demo code). The scaffold is kept.
2. Fork it for a throwaway spike: sign-up, sign-in, profile page via one Relay `me` query. Spike code is discarded.
   - Success: a friend logs in over LAN and sees their name.
   - One agent on backend, one on frontend, in parallel; hand-write the SDL contract first (`type Query { me: User }`).
   - Sign-up/in go through Better Auth (`/api/auth`); only `me` goes through GraphQL/Relay. Use a Vite dev proxy for `/graphql` and `/api/auth` for same-origin cookies.
   - Plain-HTTP LAN: password only, no secure cookies or passkeys. Bind to 0.0.0.0; Better Auth `baseURL` and `trustedOrigins` must be the LAN address.
   - Add one API test: unauthenticated `me` returns null/error.

## Open items to verify (unverified)

- Relay + Vite + Vitest wiring (babel-plugin-relay / vite-plugin-relay).
- Better Auth behind Traefik: trusted proxy / X-Forwarded headers so rate limiting, secure cookies, and URLs see real IP and https.
- Passkeys over HTTPS, including Playwright passkey e2e via Chromium virtual authenticator.
- TanStack Router intent/hover preload (`defaultPreload: 'intent'`) with Relay `loadQuery`.
- Prisma (+ MariaDB adapter) memory footprint on the 1.5GB server; pin Prisma version (npm latest points to v8 RC).
- Yoga + Hono smoke test and version pinning (no official Yoga docs page; Yoga `graphqlEndpoint` must match the Hono route).
- Better Auth disable-sign-up option (so the real app is never accidentally open).

## Deferred / out of scope for now

- MSW (add later if needed for in-browser dev).
- Central timing config (tooltip delays, debounce, transitions); use unit fake timers case by case.
- CI (GitHub Actions build + push), env validation, codegen details, dependency updates.
- Security headers beyond what Traefik provides.
- Invite-only vs open sign-up: a product decision for later.
- Email / magic links.
- Shape of list items (affects uploads, link previews).
