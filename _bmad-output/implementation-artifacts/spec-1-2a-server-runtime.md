---
title: 'Story 1.2a: Server runtime with validated config, strict headers, request logging, health check and drain'
type: 'feature'
created: '2026-12-17'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '1f30abd44c980651a64f292b4ca036c231be8ebf'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `apps/server` is an empty module skeleton, so there is nothing that starts, checks its config, sends AD-15 headers, logs safely or reports health (AD-16, NFR-4, NFR-5).

**Approach:** Add a Hono 5 server with these parts:
- `core/config` validates the six env keys;
- `core/logger` is a redacting Pino logger;
- `http/` holds the app (secure headers, request logging, `/healthz`), `startServer` with drain, and the `main.ts` entry.

The DB sits behind a `Db` interface (`ping`, `close`), and tests inject a fake. This is Story 1.2a. Story 1.2b (image, `migrate`, Compose, real Prisma pool) is in deferred-work.

## Boundaries & Constraints

**Always:**
- **Config:** `loadConfig(env)` returns a frozen `Config`, or throws `ConfigError` with `keys` (every invalid key, in table order). Messages and logs name keys only, never values.

  | Key | Valid when |
  | --- | --- |
  | `DATABASE_URL` | URL, protocol `mysql:` or `mariadb:`, non-empty host and database path |
  | `BETTER_AUTH_SECRET` | ≥ 32 characters |
  | `PUBLIC_BASE_URL` | Bare origin (path `/` or empty, no query, hash or credentials). `https:`, or `http:` only for `localhost`/`127.0.0.1`/`[::1]` |
  | `TRUSTED_PROXIES` | Set. Comma-separated IPv4/IPv6 addresses or CIDRs, spaces trimmed. Empty means none are trusted. Parsed into a `net.BlockList` |
  | `MEDIA_DIR` | Absolute path (no filesystem check) |
  | `PORT` | Decimal integer 1–65535 |

- **Entry:** `node apps/server/src/http/main.ts` (Node 26 type stripping). It loads config, and on `ConfigError` it logs one fatal line `{ invalidKeys }` and exits 1. Otherwise it serves on `0.0.0.0:PORT`. `apps/server` gets `"start"` for it.
- **Headers:** every response, including 404, 503 and `onError` 500s, carries Hono `secureHeaders` with the CSP equal to the AD-15 string joined by `; ` on one line. Hono's defaults stay on (HSTS `max-age=15552000; includeSubDomains`, `nosniff`, `Referrer-Policy: no-referrer`), with `X-Frame-Options: DENY`. No `X-Powered-By`.
- **Logging:** `createLogger(destination?)` writes Pino JSON. `redact` (censor `[Redacted]`) covers `password`, `newPassword`, `currentPassword`, `token`, `cookie`, `authorization` and `set-cookie`, at top level and one level down, plus `req.headers.*` and `res.headers.*` forms. The per-request middleware makes a child with `reqId` (`crypto.randomUUID()`, never taken from the request) and writes exactly one line on completion: `{ reqId, method, path, status, ms }`. `path` is the pathname only. It logs no headers or bodies.
- **`/healthz`:** `GET` calls `db.ping()` with a 2 s timeout. It returns `200` `ok` when that resolves true, and `503` `unavailable` on false, a throw or a timeout. Both send `Cache-Control: no-store`.
- **Drain:** `startServer({ config, logger, db, app? })` returns `{ port, shutdown() }`. `shutdown` stops accepting, waits for in-flight requests, then calls `db.close()` once. `main.ts` runs it on SIGTERM and SIGINT and exits 0, or exits 1 if the drain takes longer than 10 s.
- **`Db` placeholder:** `data/system/db.ts` exports the `Db` type and `createDb(config)`. Until 1.2b, its `ping()` resolves `false` (so `/healthz` is 503) and `close()` resolves.
- **Boundaries:** files go only in the AD-1 modules named here. `http` imports `data/system`, and `core` imports nothing app-level.

**Never:**
- No Prisma, schema, migrations, Dockerfile, Compose or CI changes (those are 1.2b).
- No routes beyond `/healthz`. No CORS, and no trust of inbound `X-Request-Id`.
- Don't change the boundary rule or `.oxlintrc.json`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Valid config | All six valid (including `TRUSTED_PROXIES=""` and `10.0.0.0/8, ::1`) | Typed, frozen `Config` | N/A |
| Each key bad | Each key missing, and each with one invalid value per rule above | `ConfigError.keys` is exactly that key | Message excludes the value |
| Several bad | `PORT=0`, `DATABASE_URL` missing | `keys` = `["DATABASE_URL","PORT"]` | N/A |
| Boot fails | `main.ts` spawned with `BETTER_AUTH_SECRET=short-secret-value` | Exit 1; output names `BETTER_AUTH_SECRET` and lacks `short-secret-value` | N/A |
| Health | Fake ping true / false / throws / never resolves | 200 / 503 / 503 / 503 after ~2 s | Fake timers allowed |
| Headers | `/healthz` 200, 503, an unknown path 404, a test route that throws | Exact CSP and the header set on all four | N/A |
| Log line | `GET /healthz?token=abc` | One line: `path` `/healthz`, a `reqId` UUID, status, ms; no `abc` | N/A |
| Redaction | `logger.info({ password, req: { headers: { cookie, authorization } }, res: { headers: { "set-cookie" } }, body: { newPassword } })` | Each value `[Redacted]` | N/A |
| Drain | A slow in-flight request, then `shutdown()` | The request completes 200; new connections are refused; `db.close` runs once, after it | N/A |

</frozen-after-approval>

## Code Map

- `apps/server/src/{core,http,data/system}/index.ts` -- `export {}` placeholders from 1.1a. Keep or re-export.
- `apps/server/package.json` -- devDeps only. Add `hono`, `@hono/node-server` and `pino` as `catalog:` dependencies (catalog has `~5.0.3`, `~2.1.13` and `~10.4.0`).
- `apps/server/tsconfig.json` -- includes `src/**/*.ts`. The base config has `allowImportingTsExtensions`, so relative imports use `.ts`.
- `vitest.config.ts` -- the `server` project picks up `apps/server/**/*.test.ts`. Coverage gates `data/**`, so `data/system/db.ts` needs a test.
- `tooling/oxlint-plugin-socialist/index.ts:413` -- a server file directly in `src/` is an error, which is why the entry is `http/main.ts`.
- Verified against the Hono 5.0.3 tarball:
  - `secureHeaders({ contentSecurityPolicy: { defaultSrc: ["'self'"], … } })` serialises in key order with `; ` separators;
  - the defaults include HSTS and `no-referrer`, and `xFrameOptions` takes a string;
  - `@hono/node-server` `serve(opts, cb)` returns a Node `Server`.

## Tasks & Acceptance

**Execution:**
- [x] `apps/server/package.json`, `pnpm-lock.yaml` -- add the deps and the `start` script.
- [x] `apps/server/src/core/config.ts` (+ test) -- `loadConfig`, `Config`, `ConfigError`.
- [x] `apps/server/src/core/logger.ts` (+ test) -- `createLogger` with redaction.
- [x] `apps/server/src/data/system/db.ts` (+ test) -- `Db`, the placeholder `createDb`.
- [x] `apps/server/src/http/app.ts` (+ test) -- `createApp({ logger, db })`: headers, request log and `/healthz`.
- [x] `apps/server/src/http/server.ts` (+ test) -- `startServer` with drain.
- [x] `apps/server/src/http/main.ts` (+ spawn test) -- entry, signals, and config-failure exit.

**Acceptance Criteria:**
- Given the repo, when `pnpm check` runs, then it exits 0 with no boundary diagnostics.
- Given valid env, when `pnpm --filter @socialist/server start` runs, then `/healthz` answers 503 with the AD-15 headers, and SIGTERM exits 0.

## Implementation Notes

## Spec Change Log

## Review Triage Log

Pass 1: blind B1–B10, edge-case E1–E15, verification-gap V1–V4 and its other findings VO1–VO2.

| # | Finding | Verdict | Evidence | Route |
|---|---------|---------|----------|-------|
| V1 | SIGINT drain path never exercised | medium | Pre-verified: the only spawn test sends SIGTERM, and deleting the SIGINT handler passes every test. | patch |
| V3 | `0.0.0.0` bind not asserted | medium | Pre-verified: every test fetches `127.0.0.1`, which a loopback-only bind also serves, so the container would refuse outside traffic. | patch |
| B2 / E3 | Redaction is case-sensitive; `Authorization`, `Cookie` and `Set-Cookie` leak | low | Pino redact paths match exact keys, and the "header-cased" test uses lowercase keys only. Adding the paths is a direct fix. | patch |
| B1 | Config secrets (`databaseUrl` with its DB password, `betterAuthSecret`) not in the redact set | low | Nothing logs config today, but adding the keys is a direct correction that removes the trap. | patch |
| B3 / E8 | `startServer` rejection in `main.ts` dies with a raw stack | low | It's a top-level await with no catch: EADDRINUSE prints an unstructured stack, unlike the config path's single fatal line. | patch |
| E1 / E2 / B9a | `DATABASE_URL` with surrounding whitespace or a multi-segment path passes | low | `new URL` trims, but the raw value is returned. `pathname.replace(/^\//,"")` leaves `a/b` non-empty. Both are direct fixes. | patch |
| E6 | `once("error", reject)` stays attached after listening and swallows later server errors | low | After resolve, a later `error` hits the settled `reject`, and because a listener exists Node doesn't surface it. Detaching is a direct fix. | patch |
| V2 | 10 s drain-timeout exit 1 untested | medium | Pre-verified gap. A test needs an injectable timeout or a 10 s+ spawn, so it fits with 1.2b's real-DB drain work. | defer |
| V4 | `start` script path not covered | low | Pre-verified gap. The 1.2b image entrypoint is where the script runs for real. | defer |
| B4 / E4 | Timed-out pings keep running and could pile up on the ~5-connection pool | maybe-false | The placeholder resolves at once. Whether hung pings hold connections depends on the 1.2b driver's own query and connect timeouts. If true, it's medium. | defer |
| B7 | No `keepAliveTimeout`/`headersTimeout` tuned for Traefik | maybe-false | Node's 5 s keep-alive is shorter than Traefik's 90 s backend idle default, which can cause intermittent 502s. Needs checking against the real proxy setup in 1.2b. If true, it's medium. | defer |
| VO1 / B6 / E12 / E5 | A 500 also writes an `unhandled error` line with the serialized `err` | low | The completion line is still exactly one; the error line is a separate event and carries no headers or bodies. One-level-down redaction covers `err.*` secrets. Folding errors into the request line adds complexity for no named harm. | reject |
| B5 / E7 / E14 | `server.close` error skips `db.close` | false | `server.close` errors only with `ERR_SERVER_NOT_RUNNING`. `shutdown` is memoised and runs only on a listening server, so that error can't happen. | reject |
| B8 / E11 | `Config` shallowly frozen; `BlockList` mutable | low | Only startup code holds config. A read-only predicate adds surface for a misuse no caller makes. | reject |
| B9b | `PUBLIC_BASE_URL` whitespace normalised; CIDR host bits accepted | low | The returned origin is the normalised value, so nothing downstream sees whitespace. `10.0.0.1/8` trusts exactly the `/8` the deployer wrote. | reject |
| B10 | Sprint tracking has one key for 1.2; Code Map cites a line number | false | Split stories share the parent key by workflow design, and the deferred entry's `source_spec: none` follows the split format. | reject |
| E9 / E15 | A signal before `startServer` resolves uses the default handler | low | The window is the few milliseconds before listen, and exit 143 during boot is harmless. Registering handlers early means restructuring the entry. | reject |
| E10 | A second SIGTERM hard-kills mid-drain | low | `once` makes a repeated signal fall to the default action, which is the conventional force-stop. | reject |
| E13 | Claim "drain waits, then `db.close` once" | false | Verified by the drain test: the in-flight 200 comes first, `db.close` follows once, and a second `shutdown()` reuses the same promise. | reject |
| E-freePort | `freePort` race in the spawn test | low | Another process would have to take the port in the microseconds between probe and bind. Fixing it adds retry logic. | reject |
| VO2 | Spawn tests ran on Node 24 | false | `pnpm check` runs under `nvm use` (`.nvmrc` 26) locally and `node-version-file: .nvmrc` in CI. The reviewer's shell skipped nvm. | reject |

## Design Notes

`/healthz` returns 503 until 1.2b. A placeholder that reports unreachable is the safe default: nothing ships an image before 1.2b, and a fake 200 would hide a missing DB. The `Db` interface is the seam that 1.2b fills with the Prisma MariaDB pool (about 5 connections).

## Verification

**Commands:**
- `pnpm vitest run --project server` -- expected: all cases pass.
- `pnpm check` -- expected: exit 0.

**Manual checks:**
- Start with valid env, `curl -si localhost:$PORT/healthz`. Expect 503 with the exact CSP, and one JSON log line without the query.
