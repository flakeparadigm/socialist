---
title: 'Story 1.2c: Container image, CI image build and Traefik-ready shutdown'
type: 'feature'
created: '2026-12-17'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'f53c9c90508c686a34b5d27e9979e8bc4cbce6d1'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-1-2b-db-delivery.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** There is no image, so the server and `migrate` (1.2a and 1.2b) can't be deployed, and CI never builds one (AD-16). Three gaps were deferred from 1.2a:
- nothing checks that the `start` script boots;
- the 10 s drain-timeout exit is untested;
- Node's 5 s keep-alive is shorter than Traefik's 90 s backend idle timeout, which can produce intermittent 502s.

**Approach:**
- **Image:** a multi-stage Dockerfile on Node 26 Alpine (musl), with a heap cap and an entrypoint that serves by default or runs `migrate`.
- **CI:** a job that builds the `linux/amd64` image and smoke-tests it.
- **Server:** keep-alive timeouts tuned for Traefik, and a testable shutdown helper.

**Decision (user):**
- The deploy target is amd64, so CI builds and smoke-tests `linux/amd64` only.
- The Dockerfile stays architecture-neutral, with no hard-coded platform or arch-specific step. A local build on an arm64 Mac produces a native arm64 image, and adding arm64 to CI later is a one-line `platforms` change.
- AD-16 ("One multi-arch image"), Story 1.2's acceptance criteria in `epics.md` and `epic-1-context.md` are reworded to match.

## Boundaries & Constraints

**Always:**
- **Base:** both stages use `node:26.13.1-alpine` pinned by index digest (`@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5`), with a comment naming the tag.
- **Build stage:**
  - Install pnpm at the root `packageManager` version.
  - Run `pnpm install --frozen-lockfile` for `@socialist/server` and its workspace dependencies only.
  - Produce a production-only bundle with `pnpm deploy --prod`, containing `src/`, `prisma/`, `prisma.config.ts`, the generated client, and `node_modules` with the `@prisma/engines` schema engine for that architecture.
  - The schema engine is installed inside the build, so the image gets the engine for its own platform.
- **Runtime stage:**
  - `/app` owned by root but readable by the non-root `node` user, and `USER node`.
  - `ENV NODE_ENV=production` and `NODE_OPTIONS=--max-old-space-size=512`. This is the heap cap for NFR-10's 1.5 GB box; Story 1.16 re-measures it.
  - No dev dependencies, tests, `.git` or `_bmad*`.
  - `EXPOSE 3000` as documentation only, because `PORT` is still required.
- **Entrypoint:** `docker/entrypoint.sh` (POSIX `sh`, `set -eu`):
  - no argument or `serve` runs `exec node src/http/main.ts`;
  - `migrate` runs `exec node src/cli/migrate.ts`;
  - anything else runs `exec "$@"`.

  `exec` keeps Node as PID 1, so SIGTERM reaches 1.2a's drain.
- **`.dockerignore`** at the repo root, the build context, excludes `node_modules`, `.git`, `_bmad*`, `coverage`, `**/data/generated` and `*.log`.
- **Keep-alive:** `startServer` sets `keepAliveTimeout = 95_000` and `headersTimeout = 96_000`, which is above Traefik's 90 s default `idleConnTimeout`. A test asserts both.
- **Shutdown helper:**
  - New `http/shutdown.ts` exports `drainOnSignal({ shutdown, logger, timeoutMs, exit })`, which returns the signal handler that `main.ts` installs for SIGTERM and SIGINT.
  - On the first signal it logs `shutting down`, then calls `exit(0)` when `shutdown()` resolves, or `exit(1)` with a fatal line when it rejects or after `timeoutMs`, whichever happens first.
  - Later signals are ignored.
  - `main.ts` keeps `DRAIN_TIMEOUT_MS = 10_000` and passes `process.exit`.
- **CI job `image`** in `.github/workflows/ci.yml`:
  - It runs independently of `check`, with `permissions: contents: read`.
  - Actions are pinned by SHA: `docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069 # v4.4.1` and `docker/build-push-action@c3c9e263c25d99ce0380d002d59b67737d91b0dc # v7.4.0`.
  - It builds `linux/amd64` with `push: false`, `load: true` and GHA layer cache.
  - It then runs `docker/smoke.sh <image>`.
- **`docker/smoke.sh`** asserts four things, and any failure fails the script:
  - no env: exit 1, and output names `DATABASE_URL`;
  - `migrate` with `DATABASE_URL=postgres://x/y`: exit 1;
  - valid env, no DB: `/healthz` returns 503 with the exact AD-15 CSP;
  - `docker stop`: exit 0 within 15 s.

**Never:**
- No registry push, release tags or deploy workflow.
- No SPA, `/media` or `create-admin` (later stories).
- No CI MariaDB service (Story 1.3).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Drain OK | `shutdown` resolves | `exit(0)` once, and the timer is cleared | N/A |
| Drain fails | `shutdown` rejects | `exit(1)` once, with a fatal line | N/A |
| Drain hangs | `shutdown` never resolves; fake timers advance by `timeoutMs` | `exit(1)` once, with a fatal `drain timed out` line, and not before | N/A |
| Second signal | The handler is called twice | One drain and one exit | N/A |
| Keep-alive | `startServer` | `keepAliveTimeout` 95000, `headersTimeout` 96000 | N/A |
| Smoke | The rows in `docker/smoke.sh` | As listed | The script exits non-zero |

</frozen-after-approval>

## Code Map

- `apps/server/src/http/main.ts` -- holds the inline `stop(signal)` with `DRAIN_TIMEOUT_MS` and `process.once("SIGTERM"/"SIGINT")`. Replace that with `drainOnSignal`, keeping the startup and config-failure paths.
- `apps/server/src/http/server.ts` -- `startServer`, where `serve(...)` returns the Node `Server`. Set the timeouts there.
- `apps/server/src/http/server.test.ts` -- already mocks `@hono/node-server`'s `serve`, so assert the timeouts on the returned server.
- `apps/server/package.json` -- `start`, `migrate`, `generate` and a `postinstall` that runs `prisma generate`. In the deploy bundle the client must exist, either through postinstall or an explicit `prisma generate` in the build stage.
- `pnpm-workspace.yaml` `allowBuilds` (`sharp`, `re2`, `@prisma/engines`, and `prisma: false`), root `packageManager` `pnpm@12.29.0`, `.npmrc` (registry, `engine-strict`).
- `.github/workflows/ci.yml` -- one job, `check`, on `ubuntu-latest` with a 15 min timeout and SHA-pinned actions. Add `image` alongside it.
- `docker/compose.yaml` -- dev MariaDB from 1.2b, used for the manual check.
- In Prisma 7.10.1, `@prisma/engines`' postinstall picks the schema engine for the platform it runs on (musl or glibc, by architecture), and `migrate` needs it at runtime.

## Tasks & Acceptance

**Execution:**
- [x] `apps/server/src/http/shutdown.ts` (+ test) -- `drainOnSignal`.
- [x] `apps/server/src/http/main.ts` -- use it.
- [x] `apps/server/src/http/server.ts` (+ test) -- the keep-alive and header timeouts.
- [x] `docker/Dockerfile`, `docker/entrypoint.sh`, `.dockerignore` -- the image.
- [x] `docker/smoke.sh` -- the image smoke test.
- [x] `.github/workflows/ci.yml` -- the `image` job.
- [x] `_bmad-output/planning-artifacts/architecture/architecture-socialist-2026-11-22/ARCHITECTURE-SPINE.md` (AD-16 Image), `_bmad-output/planning-artifacts/epics.md` (Story 1.2's CI acceptance criterion, plus the AD-16 summary bullet, which should also say `allowBuilds` is `sharp`, `re2` and `@prisma/engines`), `_bmad-output/implementation-artifacts/epic-1-context.md` (Deployment) -- reword multi-arch to: one image built for `linux/amd64` in CI (the deploy target), from a Dockerfile that stays multi-arch-capable.

**Acceptance Criteria:**
- Given the repo, when `pnpm check` runs, then it exits 0.
- Given a local `docker buildx build`, when `docker/smoke.sh` runs on the image, then every check passes.

## Implementation Notes

- **Drain with a 95 s keep-alive:** raising `keepAliveTimeout` broke 1.2a's drain test. A keep-alive socket whose request was in flight when the drain began went idle after its response and held `server.close()` open until the keep-alive expired. That is now 95 s, past the 10 s drain deadline, so `docker stop` would have exited 1. Before this change the drain only finished because the old 5 s keep-alive expired (the test took about 3 s). `startServer` now calls `closeIdleConnections()` on the next tick after each response finishes while draining. The drain test runs in about 6 ms, and it records the response server-side because the client-side order now races `db.close`.
- **Filtered install:** `pnpm install --filter "@socialist/server..."` still installs the workspace root's devDependencies (oxlint, TypeScript, Vitest) in the build stage. `--filter '!socialist'` and `include-workspace-root=false` don't change this. None of it reaches the `pnpm deploy --prod` bundle.
- **Generated client:** the deploy's own install runs the server's `postinstall` (`prisma generate`), so the bundle has the client. The build stage asserts that it exists and that a `schema-engine*` binary is present, deletes `*.test.ts` from the bundle, and fails otherwise.
- **Image:** 688 MB on disk (158 MB compressed). Most of it is the `prisma` CLI's dependency tree, which `migrate` needs at runtime. The bundle also carries `pnpm-lock.yaml` and `pnpm-workspace.yaml`, written by `pnpm deploy`. They are harmless.
- **Review fixes:**
  - `smoke.sh` has gained more checks:
    - `migrate` must name exactly `DATABASE_URL`;
    - `migrate` must report `P1001` against an unreachable DB;
    - the image must run as non-root;
    - the heap limit must equal `--max-old-space-size=512`'s `heap_size_limit`, which also counts the young generation and so is about 608 MiB, not 512;
    - `/app` must be read-only.

    A failed `docker run -d` is now recorded as a FAIL, and the stop check is skipped and counted as a FAIL when the server never became ready.
  - While draining, responses that haven't sent their headers get `shouldKeepAlive = false`, so they go out with `Connection: close`. The finish hook stays for responses whose headers were already sent.
  - `main.ts` installs the signal handler with `process.on`.
  - The image creates `/var/lib/socialist/media`, owned by `node:node` (UID/GID 1000), as a `VOLUME`.
  - `.dockerignore` excludes `.env*`.
- **Checks run (2026-12-17, Docker Desktop on arm64):**
  - `pnpm check` exits 0 with 498 tests.
  - Native arm64 `docker build` passes all four `docker/smoke.sh` checks. The image ships `schema-engine-linux-musl-arm64-openssl-3.0.x`.
  - An emulated `docker buildx build --platform linux/amd64 --load` also passes all four checks. That image ships `schema-engine-linux-musl-openssl-3.0.x` and reports `uname -m` as `x86_64`.
  - The image runs as `whoami` = `node`, with `/app` owned by root and not writable. It has no `*.test.ts` and no vitest, oxlint or typescript packages.
  - `docker/smoke.sh` against a deliberately broken image reports three FAIL lines and exits 1.
  - Not run here: the Compose MariaDB manual checks (`migrate` exit 0, `/healthz` 200). Those are left to the orchestrating session.

- Manual check (2026-12-17, the locally built arm64 image `socialist:dev`, before the review patches):
  - `migrate` from the image against Compose MariaDB printed "No pending migrations to apply" (1.2b had already applied `0_init`).
  - Served with valid env, `/healthz` returned 200. The container runs as `node`, `touch /app/x` is denied, and `NODE_OPTIONS=--max-old-space-size=512`.
  - `docker stop` drained (`draining` → `drained`), finished in about 0.1 s, and the container exited 0.
  - The image is 688 MB on disk.

## Spec Change Log

## Review Triage Log

Pass 1: blind B1–B11, edge-case E1–E10, verification-gap V1–V2.

| # | Finding | Verdict | Evidence | Route |
|---|---------|---------|----------|-------|
| V1 / B4 / E3 | Smoke check 2 can't tell whether `migrate` routing, the Prisma CLI or the engine works | medium | Pre-verified: `migrate.ts` rejects `postgres://` before resolving the CLI, so a mis-route to `main.ts` or a missing `prisma` also exits 1. | patch |
| V2 | No check covers the non-root user, heap cap or read-only `/app` | medium | Pre-verified: deleting `USER node` or `NODE_OPTIONS` keeps every smoke check green. | patch |
| B2 | A keep-alive socket can take a new request mid-drain | low | Between a response finishing and the next-tick `closeIdleConnections()`, a reused socket can carry one more request. Marking responses non-keep-alive while draining is a direct fix. | patch |
| B6 / E8 | `process.once` means a second signal kills mid-drain, contradicting "later signals are ignored" | low | After the first SIGTERM, Node's default handler applies again. `process.on` is a direct fix, because `drainOnSignal` dedupes. | patch |
| B7 / E4 | The image has no writable `MEDIA_DIR` for the `node` user | low | `/app` is read-only and nothing creates a media directory, so a named volume would be root-owned. Creating it in the Dockerfile is a direct fix. | patch |
| B10 / E6 | A failed `docker run -d` aborts smoke without a summary; check 4 runs after a failed start | low | `set -e` stops the script at the failed `run`. Guarding it is a direct fix. | patch |
| B8 | `.dockerignore` omits `.env*` | low | It's sent in the build context, though no `COPY` uses it. Adding the patterns is a direct fix. | patch |
| B1 | The 10 s drain deadline equals Docker's default stop grace | low | At 10 s, SIGKILL and our own exit 1 end the same way: a drain that slow is cut either way. Changing the 10 s value would mean editing the spec. | reject |
| B3 | The 96 s `headersTimeout` rationale is outdated | maybe-false | Whether current Node still needs `headersTimeout` > `keepAliveTimeout` would need checking against Node 26's `http` docs. If true it's only low (36 s more for slow headers behind Traefik). | reject |
| B5 / E10 | The entrypoint doesn't run the `start` script, so script drift goes unnoticed | low | `start` is the same one-line `node src/http/main.ts` that `main.test.ts` spawns. `node --run` would put Node behind a shell, which loses PID 1 signal handling. | reject |
| E1 / E2 | No init: SIGTERM before handlers are installed, or during `migrate`, is ignored by PID 1 | low | The window before handlers is milliseconds. `migrate` is a short one-off; the same signal-forwarding finding was rejected in 1.2b. | reject |
| E5 | `migrate`'s success path with a read-only `/app` is unverified | false | The manual check ran `migrate` from the image against Compose MariaDB and exited 0 ("No pending migrations"). `migrate deploy` doesn't write to the project directory. | reject |
| B9 | Only `*.test.ts` is stripped from the bundle | low | No other test-only files exist under `src/`, and Story 1.3 keeps its factories outside `apps/server/src`. | reject |
| B11 | The `packageManager` parse would include a `+sha512` suffix | false | The root `packageManager` is `pnpm@12.29.0` with no suffix. | reject |
| E7 | A flag as the first argument execs a missing command | low | The documented commands are `serve`, `migrate` and passthrough, and a bad argument fails loudly with 127. | reject |

## Verification

**Commands:**
- `pnpm check` -- expected: exit 0.
- `docker build -f docker/Dockerfile -t socialist:dev . && docker/smoke.sh socialist:dev` -- expected: exit 0.

**Manual checks (run by the orchestrating session with Docker):**
- Bring Compose MariaDB up, then run `docker run --rm --add-host=host.docker.internal:host-gateway -e DATABASE_URL=mysql://socialist:socialist-dev@host.docker.internal:3306/socialist socialist:dev migrate`. Expect exit 0.
- Serve the same image with valid env. `/healthz` should return 200, and `docker stop` should exit 0.
- Check the image size and that `whoami` is `node`.
- The local build on this arm64 Mac also proves that the Dockerfile builds natively on arm64.
