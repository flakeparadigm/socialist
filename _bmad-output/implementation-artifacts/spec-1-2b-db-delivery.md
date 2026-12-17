---
title: 'Story 1.2b: Prisma pool, forward-only migrate, binary collation and dev MariaDB'
type: 'feature'
created: '2026-12-17'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '8f319f757146be94f2ea72f586835bd1988b28d2'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-1-2a-server-runtime.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/healthz` always answers 503, because `data/system/db.ts` is a placeholder. There is no Prisma setup, no `migrate` command, nothing that sets the binary collation, and no local MariaDB (AD-16).

**Approach:** Set up Prisma 7.10.1, with a generated client in `data/generated` and the MariaDB adapter. Replace the placeholder `createDb` with a pool of 5 connections behind the same `Db` seam. Add `cli/migrate.ts`, which runs `prisma migrate deploy`. Add a first migration that sets the database's default collation to `utf8mb4_bin`, and a `docker/` Compose file for MariaDB 12.3. Story 1.2c covers the image and the CI image build.

**Decisions (user):**
- **Schema engine:** `allowBuilds` gains `@prisma/engines`, so its postinstall installs the schema-engine binary and `migrate` works offline. AD-16's native-dependency list and the 1.1a `allowBuilds` assertion change to `sharp`, `re2` and `@prisma/engines`.
- **Real-DB check:** verification is manual, run in this session before commit once the user has signed in to Docker Desktop. It covers Compose up, `migrate` (twice, to show it is idempotent), `@@collation_database` = `utf8mb4_bin`, and `/healthz` 200 with the DB up and 503 after `docker compose stop`. CI stays DB-free until Story 1.3.

## Boundaries & Constraints

**Always:**
- **Prisma layout:** everything lives under `apps/server/`:
  - `prisma.config.ts` sets `datasource.url` to `process.env["DATABASE_URL"] ?? ""`, never `env()`, because `env()` exits 0 on failure;
  - `prisma/schema.prisma` uses provider `mysql` with no models yet;
  - `prisma/migrations/`;
  - the generator is `prisma-client`, with output `../src/data/generated`, `runtime = "nodejs"`, `moduleFormat = "esm"`, and `generatedFileExtension` and `importFileExtension` both `"ts"`.
- **Generated client:** it is gitignored. `apps/server` gets `"generate": "prisma generate"` and a `postinstall` that runs it, so a fresh install and CI have the client before typecheck. Oxlint, Oxfmt and coverage ignore `apps/server/src/data/generated/**`.
- **Dependencies:** `prisma`, `@prisma/client` and `@prisma/adapter-mariadb` are runtime `dependencies` of `apps/server` (via `catalog:`), because `migrate` runs from the image.
- **`createDb(config)`:**
  - **Pool:** `new PrismaClient({ adapter: new PrismaMariaDb({ … }) })`, built from `config.databaseUrl`, with `connectionLimit: 5`, `connectTimeout: 2000` and `acquireTimeout: 2000`. Nothing connects at construction time, so boot needs no DB.
  - **`ping()`:** runs `SELECT 1`. It resolves `true` on success and `false` on any error, and never throws. It is single-flight: concurrent calls share one in-flight query, so hung pings can't pile up on the pool.
  - **`close()`:** calls `$disconnect()`, idempotently.
- **`migrate`:**
  - `node apps/server/src/cli/migrate.ts`, exposed as `apps/server` `"migrate"`.
  - It validates only `DATABASE_URL`, using a new `loadDatabaseUrl(env)` in `core/config` that shares 1.2a's rule. A bad value writes one fatal `{ invalidKeys: ["DATABASE_URL"] }` line and exits 1.
  - It runs the `prisma` CLI (`require.resolve("prisma/build/index.js")`) with `migrate deploy`, from `apps/server/`.
  - It passes `DATABASE_URL` with a `mariadb:` scheme rewritten to `mysql:`, because migrate rejects `mariadb:`.
  - It inherits stdio and exits with the CLI's exit code.
- **Startup never migrates:** `http/` doesn't import `cli/`, and the AD-1 boundary rule already forbids it.
- **Build scripts:** in `pnpm-workspace.yaml`, `allowBuilds` is exactly `sharp`, `re2` and `@prisma/engines`. Update the AD-16 Runtime bullet in `ARCHITECTURE-SPINE.md` and the `tooling/build-target.test.ts` assertion to match.
- **Collation:** `prisma/migrations/0_init/migration.sql` contains `ALTER DATABASE CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;`.
- **Compose:** `docker/compose.yaml` has one `mariadb` service:
  - image `mariadb:12.3`, started with `--character-set-server=utf8mb4 --collation-server=utf8mb4_bin`;
  - dev-only credentials for database `socialist`;
  - port `127.0.0.1:3306:3306`;
  - a `healthcheck` using `healthcheck.sh --connect --innodb_initialized`;
  - a named volume.

  A comment gives the matching dev `DATABASE_URL`.

**Never:**
- No Dockerfile, no image build and no CI changes (that's 1.2c).
- No models, Better-Auth tables or `data.tx` (Stories 1.5 and 1.6). No test harness or seed factories (Story 1.3).
- Don't change 1.2a's `/healthz`, header or drain behaviour.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Ping, DB down | `createDb` on a closed port | `ping()` resolves `false` within 5 s, and `close()` resolves | Never throws |
| Single-flight | Two concurrent `ping()` calls while one is pending | One query is issued, and both get the same result | N/A |
| Close twice | `close(); close()` | Both resolve | N/A |
| Migrate, bad URL | `DATABASE_URL` missing or `postgres://…` | Exit 1; one fatal line naming `DATABASE_URL`, without the value | N/A |
| Migrate, DB down | Valid `mysql://` URL on a closed port | Non-zero exit from the CLI (P1001) | N/A |
| Scheme rewrite | `mariadb://u:p@h:1/x` | The CLI receives `mysql://u:p@h:1/x` | Unit-test the pure helper |
| No migrate on boot | `http/**` imports | No import reaches `cli/` | Covered by the existing boundary lint |

</frozen-after-approval>

## Code Map

- `apps/server/src/data/system/db.ts` -- 1.2a's placeholder `createDb(_config)`, which returns `{ ping: false, close }`. Keep the `Db` type and the signature. `data/system` may import the Prisma client (AD-1).
- `apps/server/src/data/system/db.test.ts` -- placeholder tests. Rewrite them for the matrix.
- `apps/server/src/core/config.ts` -- `parseDatabaseUrl` (single path segment, no whitespace) to reuse for `loadDatabaseUrl`, and `ConfigError`.
- `apps/server/src/http/main.ts` -- already calls `createDb(config)` and drains through `db.close()`. No change.
- `apps/server/package.json` -- add the deps and the `generate`, `postinstall` and `migrate` scripts.
- `pnpm-workspace.yaml` -- the catalog pins `prisma`, `@prisma/client` and `@prisma/adapter-mariadb` exactly at 7.10.1. `allowBuilds` holds `sharp` and `re2`.
- `tooling/build-target.test.ts` -- asserts that `allowBuilds` is exactly `sharp` and `re2`.
- `.oxlintrc.json` / `.oxfmtrc.json` `ignorePatterns`, `vitest.config.ts` coverage `include` (add `exclude` for generated), `.gitignore`.
- Spike facts (Prisma 7.10.1):
  - zero-model `generate` works without `DATABASE_URL`;
  - the generated output is 8 files of about 32 KB; it runs under `node` type stripping and passes `tsc` 7 with our flags; it contains `any`;
  - the adapter accepts a config object or a URL, with `connectionLimit` defaulting to 10;
  - against an unreachable DB, the first query fails after about 2 × `acquireTimeout` (P2010);
  - `$disconnect` takes about 1 ms;
  - `migrate deploy` with an unreachable DB exits 1 (P1001) after about 5 s;
  - `migrate` rejects `mariadb:` URLs (P1013).

## Tasks & Acceptance

**Execution:**
- [x] `apps/server/package.json`, `pnpm-lock.yaml`, `.gitignore`, `.oxlintrc.json`, `.oxfmtrc.json`, `vitest.config.ts` -- the deps, the scripts and the generated-dir exclusions.
- [x] `apps/server/prisma.config.ts`, `apps/server/prisma/schema.prisma`, `apps/server/prisma/migrations/0_init/migration.sql`, `apps/server/prisma/migrations/migration_lock.toml` -- the Prisma setup.
- [x] `apps/server/src/core/config.ts` (+ test) -- `loadDatabaseUrl`.
- [x] `apps/server/src/data/system/db.ts` (+ test) -- the real pool, the single-flight `ping` and the idempotent `close`.
- [x] `apps/server/src/cli/migrate.ts` (+ test) -- validation, the scheme rewrite helper, and spawning the CLI.
- [x] `pnpm-workspace.yaml`, `tooling/build-target.test.ts`, `_bmad-output/planning-artifacts/architecture/architecture-socialist-2026-11-22/ARCHITECTURE-SPINE.md` -- allow `@prisma/engines` builds.
- [x] `docker/compose.yaml` -- dev and test MariaDB 12.3.

**Acceptance Criteria:**
- Given a fresh `pnpm install --frozen-lockfile`, when `pnpm check` runs, then the generated client exists and the check exits 0.

## Implementation Notes

- `allowBuilds` also carries `prisma: false`. The `prisma` package has a `preinstall` that only warns about legacy versions, and pnpm 12 fails the install (ERR_PNPM_IGNORED_BUILDS) when a build script is left undecided, so it is explicitly denied. The allowed set is exactly `sharp`, `re2` and `@prisma/engines`, and the new `build-target.test.ts` case asserts that.
- `createDb` builds the pool from the URL's host, port, credentials and database. URL query options are not passed through.
- On a clean runner, `@prisma/engines`' postinstall downloads the schema engine during install. `migrate` then runs offline.

- Manual real-DB check (2026-12-17, Docker 29.9.3, `mariadb:12.3`, after the review patches):
  - `docker compose -f docker/compose.yaml up -d --wait` reports the container Healthy.
  - `migrate` run 1 applied `0_init` and exited 0. Run 2 found "No pending migrations to apply" and exited 0.
  - `SELECT @@collation_database, @@character_set_database` returns `utf8mb4_bin  utf8mb4`, and `_prisma_migrations` shows `0_init` finished.
  - `/healthz`:
    - 200 in 0.04 s with the DB up;
    - 503 in 2.0 s (twice) after `docker compose stop`;
    - 200 again after `docker compose start`, so the ping recovers.
  - SIGTERM drained the server (`draining` → `drained`) and it exited 0.

## Spec Change Log

## Review Triage Log

Pass 1: blind B1–B11, edge-case E1–E7, verification-gap V1–V2.

| # | Finding | Verdict | Evidence | Route |
|---|---------|---------|----------|-------|
| E1 / B4 | A ping that stalls on an acquired connection never clears `inFlight`, so `/healthz` stays 503 forever | medium | `POOL_OPTIONS` sets only connect and acquire timeouts. With no socket or query timeout, a black-holed `SELECT 1` never settles, and single-flight returns the same pending promise forever. | patch |
| B3b | URL query options such as `?ssl=true` pass validation and are silently dropped | medium | `poolConfig` reads only host, port, credentials and path, and `parseDatabaseUrl` accepts any search string, so a URL asking for TLS connects in plaintext. | patch |
| E2 | A malformed percent-escape crashes `createDb` at boot | low | `new URL` keeps `%zz`, `parseDatabaseUrl` accepts it, and `decodeURIComponent` throws a URIError outside `main.ts`'s try. Rejecting it in the validator is a direct fix. | patch |
| E3 / B3a | An IPv6 host reaches the driver with brackets | low | `URL.hostname` is `[::1]`. Stripping the brackets is a direct fix. | patch |
| E6 / V1 | The `allowBuilds` test parser stops at the first comment or blank line | medium | Pre-verified: a comment followed by `esbuild: true` leaves the test green. | patch |
| B6 | The "construction opens no connection" test can't fail | low | It points at a closed port, so a connect attempt at construction would fail silently. A counting `net` server is a direct fix. | patch |
| B1a | The migration comment says later tables inherit the collation | low | Prisma's MySQL migrations emit an explicit `COLLATE utf8mb4_unicode_ci` on each `CREATE TABLE`, so the comment is wrong. Rewording it is a direct fix. | patch |
| B10 | Compose project and volume are named after the `docker/` folder | low | Without `name:`, the project is `docker` and the volume `docker_mariadb-data`, which collides with other repos. Adding `name: socialist` is a direct fix. | patch |
| B1b | Tables from Prisma migrations won't use the binary collation | medium | This is pre-existing in Prisma's DDL, not something this story causes: the DB default is binary as AD-16 says, but Prisma overrides it per table. Stories 1.5/1.6 must keep table collation binary. | defer |
| V2 | Real-DB `ping` true, migrate success and idempotence, and the collation are unverified in CI | medium | Pre-verified. The user chose a manual check now and a DB-free CI until the Story 1.3 harness. | defer |
| E4 / B11b | `migrate` doesn't forward SIGTERM/SIGINT to the Prisma child | low | Stopping a container mid-migrate is rare, and MariaDB DDL isn't transactional either way. Forwarding signals adds handlers. | reject |
| E5 | A rejected `$disconnect` is cached | low | `close` runs once, at drain, right before exit. Retrying it is not a real path. | reject |
| B5 | `ping()` after `close()` may reconnect | low | Only `/healthz` pings, and it stops when the server drains before `close`. The process exits afterwards. | reject |
| B2 | `migrate.ts` resolves the `prisma` package past the Prisma boundary rule | false | It spawns the Prisma CLI and imports no client. AD-1 restricts the generated client, and the Structural Seed places `migrate` in `cli/`. | reject |
| E7 / B9 | `allowBuilds` has a fourth `prisma: false` key; the Code Map says an assertion existed before | low | The denial is recorded in Implementation Notes, and the allowed set is exactly the three. Fixing the Code Map's wording would mean editing this spec. | reject |
| B7 | The ledger still lists the single-flight item and the old 1.2b scope as open | low | Append-only: a resolution entry is appended at present time. | reject |
| B8 | Thin ACs; manual results not recorded | low | Manual results go in Implementation Notes before commit. Adding more ACs would mean editing this spec. | reject |
| B11a | Install downloads the schema engine; real-adapter tests add about 4 s each | low | Recorded in Implementation Notes. CI already has network access for install. | reject |

## Design Notes

`ping` is single-flight because `/healthz` stops waiting at 2 s while the query keeps running. Sharing the query caps hung pings at one pool connection, which settles 1.2a's deferred pile-up item. `acquireTimeout: 2000` makes a down DB fail in about 4 s, rather than the default 20 s.

## Verification

**Commands:**
- `pnpm vitest run --project server` -- expected: all cases pass.
- `pnpm check` -- expected: exit 0.

**Manual checks (run by the orchestrating session after implementation, with Docker signed in):**
- `docker compose -f docker/compose.yaml up -d --wait`, then `DATABASE_URL=<dev url> pnpm --filter @socialist/server migrate`, run twice. Both exit 0.
- `SELECT @@collation_database` returns `utf8mb4_bin`.
- With valid env, `/healthz` returns 200. After `docker compose stop`, it returns 503 within about 5 s.
