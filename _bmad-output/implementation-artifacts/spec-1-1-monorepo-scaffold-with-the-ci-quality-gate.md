---
title: 'Story 1.1a: Workspace, toolchain and CI gate'
type: 'chore'
created: '2026-11-22'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'dccb3803a0b2afc3f47756da47d1947f6d14029d'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The repo has only planning docs and no code. Every later story assumes a pnpm workspace whose lint, format, typecheck and DB-free tests run in CI.

**Approach:** Scaffold the pnpm workspace (`apps/web`, `apps/server`, `packages/shared`, `docker/`) per the Structural Seed. Add one root `check` script (Oxlint, Oxfmt check, typecheck, Vitest with v8 coverage) and a GitHub Actions workflow that runs it.

**Decision (split):** Story 1.1 is split. This spec is 1.1a. The AD-1 boundary rule, the Prisma and metascraper import bans and their fixture matrix are Story 1.1b (see `deferred-work.md`). This spec only wires Oxlint so 1.1b can add rules.

## Boundaries & Constraints

**Always:**
- **Node:** Node 26 LTS is pinned only in `.nvmrc`. CI reads it via `node-version-file`. `engines.node` is `>=26`, and `packageManager` is pnpm 12.21.x (latest patch).
- **Exact pins:** the Stack table is recorded once as a pnpm `catalog:` in `pnpm-workspace.yaml`. Each npm row is pinned to the latest published patch of the stated minor, or to the exact stated version. graphql-armor uses the current latest. RTL is `@testing-library/react`, current latest. Node, pnpm and MariaDB are not catalog entries.
  - Tool-only extras are pinned exact too: `@vitest/coverage-v8`, `@types/node`, `browserslist`, `browserslist-to-esbuild`.
  - Packages install only what this story uses. Later stories use `catalog:`.
- **Native builds:** pnpm `allowBuilds` names only `sharp` and `re2`.
- **Lint:** Oxlint has `react/no-danger` as an error (AD-15) and ignores the planning dirs. Nothing else is required here.
- **Browsers:** `browserslist` in root `package.json` is the only definition: `last 2 Chrome versions, last 2 Firefox versions, last 2 Safari versions, last 2 iOS versions, last 2 ChromeAndroid versions, last 2 FirefoxAndroid versions`. Vite `build.target` is derived from it.
- **Coverage:** v8 over `apps/server/src/{policy,data,services}/**`, with an 80% lines threshold. Module entry points are `export {}` only, so the empty scaffold passes.

**Never:**
- No AD-1 boundary rule or import bans (1.1b).
- No app runtime code: no Hono, Yoga, Prisma schema, Better-Auth, React UI or Dockerfile (Stories 1.2 to 1.9). `docker/` gets only `.gitkeep`.
- No MariaDB or Playwright in CI yet.
- No ESLint or Prettier, and no `^` or `~` ranges.
- No lint or format of `_bmad*`, `.claude`, `.agents`, `.bmad-loop` or `pnpm-lock.yaml`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Clean gate | Fresh clone, `nvm use && pnpm install && pnpm check` | Exit 0, coverage gate included | N/A |
| Broken code | A type error, lint error (`dangerouslySetInnerHTML`), unformatted file or failing test | `pnpm check` exits non-zero | CI job fails |
| GraphQL format | `packages/shared/schema/base.graphql` | Formatted by Oxfmt, or excluded with the reason in the Oxfmt config (OI-6) | N/A |
| Build target | `apps/web/vite.config.ts` loaded | `build.target` is non-empty and equals the browserslist-derived list | Test fails |

</frozen-after-approval>

## Code Map

- Greenfield. Only `.gitignore`, `_bmad*`, `.claude`, `.agents` and `.bmad-loop` exist. Don't modify them, except to append `.gitignore` entries (`node_modules/` and `coverage` are already ignored).
- `ARCHITECTURE-SPINE.md` › Stack (~line 562), Structural Seed (~592), OI-6 (~671). `test-design-qa.md` › the coverage gate.
- Remote is GitHub, so CI is GitHub Actions. Node 26 is available locally via nvm.

## Tasks & Acceptance

**Execution:**
- [x] `.nvmrc`, `package.json`, `pnpm-workspace.yaml` -- Node pin, workspace globs, catalog, `allowBuilds` map, engines/packageManager, `browserslist`, scripts `lint`, `fmt`, `fmt:check`, `typecheck`, `test`, `check` (runs all, failing on the first error).
- [x] `tsconfig.base.json`, a `tsconfig.json` per package, root `tsconfig.json` (tooling and config files) -- strict TS 7. `typecheck` = `tsc --noEmit` per project (no project references).
- [x] `apps/server/{package.json,tsconfig.json}`, `apps/server/src/{core,http,graphql,services,policy,data,data/system,auth,previews,fetch,media,cli}/index.ts` (`export {}`) -- the Structural Seed module folders.
- [x] `apps/web/{package.json,tsconfig.json,vite.config.ts}`, `apps/web/src/{routes,features,relay,ui,theme}/index.ts` (`export {}`) -- the Vite config sets only `build.target` from browserslist.
- [x] `packages/shared/{package.json,tsconfig.json}` (`@socialist/shared`), `src/index.ts`, `schema/base.graphql` (`scalar DateTime`).
- [x] `.oxlintrc.json` -- `react/no-danger` error and `ignorePatterns` for planning dirs.
- [x] `.oxfmtrc.json` -- ignores planning dirs and the lockfile. `.graphql` is either handled natively or ignored with the reason.
- [x] `vitest.config.ts` -- projects `shared` (`packages/shared/**/*.test.ts`) and `tooling` (`tooling/**/*.test.ts`). Root-level coverage as above.
- [x] `tooling/build-target.test.ts` -- covers the Build target matrix row.
- [x] `packages/shared/src/index.test.ts` -- trivial test.
- [x] `.github/workflows/ci.yml` -- push and pull_request: checkout, pnpm, Node from `.nvmrc`, `pnpm install --frozen-lockfile`, `pnpm check`, upload the coverage summary.
- [x] `docker/.gitkeep`

**Acceptance Criteria:**
- Given a fresh clone, when `pnpm install` then `pnpm check` runs, then it exits 0, and `pnpm-lock.yaml` is committed.
- Given CI on a push, when the workflow runs, then it runs Oxlint, the Oxfmt check, typecheck and Vitest with coverage, and fails on any error.
- Given `pnpm-workspace.yaml`, then `allowBuilds` names only `sharp` and `re2`, and every npm Stack row has an exact catalog pin.
- Given the coverage report, then it lists `policy/`, `data/` and `services/` with an 80% lines threshold.

## Implementation Notes

- OI-6 settled: Oxfmt 0.79 formats `.graphql` natively. `fmt:check` fails on a misformatted `.graphql` file, so no exclusion is needed.
- Added `.npmrc` (`registry=https://registry.npmjs.org/`). Without it the lockfile recorded a corporate mirror's tarball URLs from the user-level npm config.
- Added `.editorconfig` (`root = true`, 2-space). Oxfmt honours EditorConfig over `.oxfmtrc.json`, and without it a home-directory `.editorconfig` changed local formatting.
- Catalog: `react-dom` pinned with the React row. graphql-armor is the umbrella `@escape.tech/graphql-armor` 3.2.0. Playwright is `@playwright/test` 1.65.1. `@mantine/hooks` and `graphql` are not Stack rows and are left to the stories that need them.
- Coverage text reporter uses `skipEmpty: false` so the empty gated modules still appear. Zero-statement files report 100%, so the empty scaffold passes. A new untested `services/` file fails the 80% gate (checked).
- Verified on Node 26.13.1 / pnpm 12.21.0: `pnpm check` exits 0. Lint (`dangerouslySetInnerHTML`), format (`.graphql`), typecheck and the coverage threshold each fail on a broken input. CI action majors (checkout v7, pnpm/action-setup v6, setup-node v7, upload-artifact v7) exist upstream. CI has not yet run on GitHub.
- `pnpm install` needs to run outside the command sandbox (pnpm 12 store lock).
- Root `.gitignore` ignores `public/`. This will hide `apps/web/public/` when Story 1.9 adds it.

## Spec Change Log

## Review Triage Log

Pass 1 (blind-hunter B1–B10, verification-gap V1–V2 plus others, edge-case-hunter E1–E5):

| # | Finding | Verdict | Evidence | Route |
|---|---------|---------|----------|-------|
| B1 / E5 | No Vitest project includes `apps/server/**` or `apps/web/**` tests | medium | `vitest.config.ts` projects only include `packages/shared` and `tooling`. A first `services/*.test.ts` would never run, and its source would fail the 80% gate. | patch |
| B2 | Web tsconfig lacks `vite/client` types | low | No web code uses `import.meta.env` or asset imports yet. Web runtime code is excluded by intent (Never: React UI, 1.9). | reject (out of scope) |
| B3 | `jsx` enabled with no `@types/react` | low | No `.tsx` exists. React UI is excluded by intent (1.9). | reject (out of scope) |
| B4 | `engines.node >=26` not enforced on install | low | `.npmrc` has no `engine-strict`, so pnpm only warns on older Node. One-line fix. | patch |
| B5 | `typecheck` hardcodes package list | medium | The script names three packages. A new `apps/*` or `packages/*` package would skip typecheck silently. | patch |
| B6 / E1 / E2 / E3 / E4 | Single browserslist source not robustly enforced | low | The test checks only `.browserslistrc` in four hardcoded dirs. It misses `browserslist` files, intermediate `apps/` and new packages. `vite.config.ts` resolves config by lookup, so a stray file or the `BROWSERSLIST` env var would win. | patch |
| B7 | CI has no concurrency group or timeout | low | Superseded runs keep running, and a hung job runs to the GitHub default of 6h. The push+PR triggers are as the spec states. | patch (concurrency + timeout only) |
| B8 | Actions pinned by major tag | low | Tags are mutable. The repo pins every dependency exactly, so SHA pins match the intent. | patch |
| B9 | Coverage artifact has no per-file detail | false | The `text` reporter (`skipEmpty: false`) prints the per-file table in the CI log. The summary artifact is what the spec asks for. | reject |
| B10 | Lint/format ignore lists duplicated; `coverage/` not ignored | low | Both tools honour `.gitignore`. With `coverage/` present, lint and format pass on the same 36 files. The duplication is two 5-line lists with no named breakage. | reject |
| V1 | `react/no-danger` gate only checked manually | medium | Pre-verified. No test runs oxlint on a `dangerouslySetInnerHTML` fixture, so a downgrade to `warn` passes CI. 1.1b builds the Oxlint-JSON fixture harness. | defer (to 1.1b harness) |
| V2 | Coverage scope and threshold not asserted | medium | Pre-verified. Every gated module is empty, so removing `thresholds` still passes. A config-import test like `build-target.test.ts` is trivial. | patch |
| V-o1 | CI never run on GitHub | maybe-false | Needs a push (step forbids remote ops). Settle by the first CI run after push. | reject (verified at PR time) |
| V-o2 | Shared trivial test asserts little | false | The spec asks for a trivial test. Its job is to make the `shared` project non-empty. | reject |


## Verification

**Commands:**
- `pnpm install --frozen-lockfile` -- expected: succeeds, and only sharp/re2 may run build scripts.
- `pnpm check` -- expected: exit 0.
- `pnpm oxfmt --check packages/shared/schema` -- expected: formatted, or reported as ignored with the reason in the config.

**Manual checks:**
- Temporarily add a `dangerouslySetInnerHTML` use and a type error, confirm `pnpm check` fails on each, then revert.
