---
title: 'Story 1.1d: Prisma and banned-package rules, and schema tests'
type: 'chore'
created: '2026-11-22'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '550f2ca2630bf2d57e815a494a03d1a3010b0d51'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-1-1c-web-layers-and-cross-package.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 1.1's remaining ACs are unmet. Any module can import `@prisma/*` or the generated Prisma client, and `metascraper-*` can be imported anywhere (AD-1, AD-14). Nothing proves the rule's options schema rejects a bad config.

**Approach:** Add two option blocks to `socialist/boundaries`, `prisma` and `banned`, checked for every governed tree. Add tests that lint with deliberately invalid configs. This completes Story 1.1 (1.1a to 1.1d).

**Decision (user request):** Also switch the CI job from `ubuntu-latest` to `ubuntu-slim` to reduce CI cost. The repo is private, and `pnpm check` takes about 2 s locally.

## Boundaries & Constraints

**Always:**
- **Options:** `.oxlintrc.json` gains exactly:

  ```jsonc
  "prisma": { "packages": ["@prisma/*", "prisma"], "paths": ["apps/server/src/data/generated/**"], "allowIn": ["data", "data/system"] },
  "banned": [{ "packages": ["metascraper-*", "@metascraper/helpers"], "allowIn": ["apps/server/src/previews/metascraper.ts"], "ad": "AD-14" }]
  ```
- **Package patterns:**
  - A bare specifier's package name is `@scope/name`, or `name`, with any subpath stripped.
  - A pattern must match the whole name. `*` matches any run of characters other than `/`.
  - Subpaths of a matched name match too.
  - `@socialist/*` names are never matched here.
  - The core `metascraper` package doesn't match `metascraper-*` and stays allowed. AD-14 bans only the plugins and helpers.
- **Path patterns:** each is a checkout-root-relative prefix ending `/**`. It matches a resolved relative or package target under that prefix.
- **Order:** the bare-specifier checks run first (`banned`, then `prisma.packages`), then `prisma.paths` on the resolved target, then the existing 1.1c checks. **The first rule that reports ends the check for that import**, so each import gets at most one diagnostic.
  - A web or shared import of `apps/server/src/data/generated/**` therefore gets the Prisma message instead of 1.1c's cross-package message. No existing 1.1c case covers that path.
- **Prisma:**
  - A match is allowed only for a server source in an `allowIn` module. Web, shared and every other server module get an error.
  - An allowed path match skips the module table, so `data/system` may import the client inside `data/`.
- **Banned:** a match is allowed only when the source path, relative to `moduleOf(context.filename).checkoutRoot`, **equals** an `allowIn` entry. Otherwise it is an error with the entry's `ad`.
- **Import forms:** every form 1.1b checks, including literal bare specifiers. `better-auth/*` and all other packages stay ungoverned.
- **Messages:** lists are joined with `, `, without quotes. `<label>` is the 1.1c source label.
  - Prisma: `AD-1: <file> (<label>) imports "<spec>"; only <allowIn> may import the Prisma client.`
  - Banned: `<ad>: <file> (<label>) imports "<spec>"; <packages> may be imported only in <allowIn>.`
- **Schema:**
  - Requires `server`, `web`, `prisma` and `banned`.
  - `prisma` requires `packages`, `paths` (non-empty string arrays) and `allowIn` (server-module enum).
  - `banned` entries require `packages` (non-empty), `allowIn` (strings) and `ad` (`^AD-[0-9]+$`).
  - `additionalProperties: false` throughout.
- **Bad-config behaviour (spiked):**
  - oxlint 1.94 exits **1** and prints plain text, not JSON, to **stdout**: `Failed to setup JS plugin options:` / `Error: Options validation failed for rule 'socialist/boundaries':` … `Errors:` with one reason line per violation, for example `Unexpected property "bogus".` or `Value "nope" should be equal to one of the allowed values.`
  - Each bad case asserts that header **and its own reason**.
  - The temp-config writer (absolute `jsPlugins` path) has a valid control config that must exit 0.
- **CI:** `runs-on: ubuntu-slim` with `timeout-minutes: 10`. GitHub kills `ubuntu-slim` jobs at a hard 15 minutes, so our timeout fires first. The steps and SHA-pinned actions are unchanged.

**Never:**
- Don't change any passing 1.1b or 1.1c case.
- No new dependency or `no-restricted-imports`.
- Don't create a Prisma schema or generated client.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Drift | Whole rule options vs `["error", { server, web, prisma, banned }]` literals, with key order | Deep-equal | Existing drift test rewritten, not duplicated |
| Prisma package | `auth`, `services`, `http` → `@prisma/client`; web `ui` → `@prisma/client`; shared → `prisma/config` / `data` → `@prisma/client`; `data/system` → `@prisma/adapter-mariadb`; `data` → `import type` from `@prisma/client/runtime`; `auth` → `better-auth/adapters/prisma`; `services` → `@prismax/client` | 1 error each / clean | Exact counts |
| Prisma path | `services`, `policy` → `../data/generated/x`; web → `@socialist/server/src/data/generated/x` and relative / `data` → `./generated/prisma/client.ts`; `data/system` → `../generated/prisma/client.ts` | Exactly 1 error, Prisma message / clean | Exact counts; `policy` and web messages asserted in full |
| Metascraper | `previews/other.ts` → `metascraper-title`; web `features` → `@metascraper/helpers`; `fetch` → `require("metascraper-image")`; `previews` → `metascraper-title/x`; `previews/metascraper/index.ts` → `metascraper-title` / `previews/metascraper.ts` → `metascraper-title`, `metascraper-image`; `services` → `metascraper`, `x-metascraper-title` | `AD-14:` 1 error each / clean | Exact counts |
| Forms | `policy` → `@prisma/client` via `export * from`, `import()`, `import x = require()` | 1 error each | Asserted |
| Bad config | Unknown top-level key; missing `prisma`; missing `banned`; unknown web layer key; unknown server module in an allowance; web layer as a server allowance; `prisma` without `allowIn`; empty `prisma.packages`; empty `prisma.paths`; unknown module in `prisma.allowIn`; unknown key in `prisma`; `banned` entry without `ad`; `ad: "XYZ"`; `banned` entry without `packages` or with empty `packages`; unknown key in a `banned` entry | Exit 1, the header, and that case's reason line | Plus the valid control config at exit 0 |
| Real tree | `pnpm lint` | No diagnostics | Asserted |

</frozen-after-approval>

## Code Map

- `tooling/oxlint-plugin-socialist/index.ts` (438 lines):
  - `check()` (around line 353) returns when `resolveTarget` gives `null` (bare), then `placeOf`, then cross-package, then the table.
  - Put the bare checks before that return and the `prisma.paths` check right after `placeOf`, each returning after it reports.
  - Labels and `report` live in `create()`, the schema is around line 274, and `checkDynamic` already routes literals to `check`.
  - Export `matchesPackage(pattern, name)`.
- `tooling/boundaries.test.ts` (381 lines):
  - The drift test (around line 193) asserts `toEqual(["error", { server, web }])` and keys `["server","web"]`. Rewrite both.
  - `runOxlint` (around line 148) throws on non-JSON output, so bad-config cases need a sibling runner returning `{ status, stdout }`.
- `.github/workflows/ci.yml` -- `runs-on: ubuntu-latest`, `timeout-minutes: 15`.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` -- `1-1-monorepo-scaffold-with-the-ci-quality-gate: in-progress`.

## Tasks & Acceptance

**Execution:**
- [x] `tooling/oxlint-plugin-socialist/index.ts` -- matcher, checks with early return, messages, schema.
- [x] `.oxlintrc.json` -- the two blocks.
- [x] `tooling/lint-fixtures/**` -- the matrix cases.
- [x] `tooling/boundaries.test.ts` -- rewritten drift test, bad-config runner and cases, and full-text messages for one Prisma package, the `policy` path case, the web path case and one `AD-14` case.
- [x] `.github/workflows/ci.yml` -- `runs-on: ubuntu-slim`, `timeout-minutes: 10`.

**Acceptance Criteria:**
- Given the repo, when `pnpm check` runs, then it exits 0.
- Given any `prisma` or `banned` value is changed, when the tests run, then they fail.
- Given 1.1b and 1.1c cases, when the tests run, then they still pass.
- Given the first push after this story, when CI runs on `ubuntu-slim`, then it passes. This is checked by hand after push, since it can't be verified locally.

## Implementation Notes

- New exports: `packageName(spec)` (bare-specifier name, or `null` for relative, absolute and `file:`), `matchesPackage(pattern, name)` (strips a subpath itself, never matches `@socialist/*`), `PrismaOptions` and `BannedOptions`.
- Bare checks run in `check()` before `resolveTarget`. A `banned` entry whose `allowIn` contains the source continues to the next check, so an allowed metascraper file is still subject to the Prisma check.
- The schema does not constrain `prisma.paths` entries to end in `/**` (not in the spec's schema list). The matcher treats an entry without `/**` as a directory prefix.
- 27 new fixtures (all under `tooling/lint-fixtures`), a `matchesPackage` table, 16 bad-config cases plus the control config, and 4 new full-text messages. The "every diagnostic" test now accepts `AD-1:` or `AD-14:`.
- Verified: `pnpm check` exits 0 (335 tests). Mutations: the manual `data/system` check fails 5 tests; changing `ad` in the config fails 3; dropping `minItems` fails 3; removing the path check's early return fails 6.

- Post-push CI outcome: on `ubuntu-slim`, `pnpm check` panicked in oxlint at `oxc_allocator/src/pool/fixed_size.rs:112` (`FixedSizeAllocator::try_new(..).unwrap()`). With JS plugins loaded, oxlint 1.94 pre-creates one 4 GiB fixed-size allocator per thread and assumes virtual-memory overcommit, which the `ubuntu-slim` container refuses. `--threads=1` (e790cc4) also failed, so a single 4 GiB reservation doesn't fit. Per the user's decision, CI is reverted to `runs-on: ubuntu-latest` with `timeout-minutes: 15`, and the thread limit was removed. This supersedes the frozen "switch to `ubuntu-slim`" decision. `ubuntu-slim` can't host oxlint JS plugins until oxc handles a failed reservation.

## Spec Change Log

## Review Triage Log

Pass 1 (blind B1–B12, edge-case E1–E9, verification-gap V1, plus one gap found while verifying). Probes were run with oxlint on a temp tree.

| # | Finding | Verdict | Evidence | Route |
|---|---------|---------|----------|-------|
| B1 / E1 | Bare-directory import of the generated client bypasses the Prisma path check | high | Probe: `services` → `"../data/generated"` gives **no diagnostic**. It resolves to `data/generated.ts`, misses the `data/generated/` prefix, and then passes the table (`services` may import `data`). | patch |
| B2 / E2 | `prisma.paths` not forced to end in `/**`; mid-path globs compared literally | low | The schema has only `nonEmptyStrings`. Adding a schema `pattern` is a direct fix, and it lets the non-`/**` branch go. | patch |
| B3 / B4 / E3 / E4 | Empty `banned`, `banned[].allowIn` or `prisma.allowIn` accepted, producing broken messages or silently disabling AD-14 | low | No `minItems`. "may be imported only in ." is possible. `minItems: 1` is a direct fix. | patch |
| E7 | A package pattern with a subpath can never match | low | `packageName` strips subpaths before matching, so a pattern like `prisma/config` is dead config. A schema `pattern` is a direct fix. | patch |
| B5 | Type-only, re-export and `typeof import()` Prisma imports outside `data` untested | low | Probe: all three are reported today (`services`, web `ui`, shared). No fixture pins it. | patch |
| G1 | Banned `allowIn` "ends with" mutation survives | medium | Found while verifying: replacing equality with an ends-with on `previews/metascraper.ts` passed all 334 tests. Probe: `fetch/previews/metascraper.ts` is correctly flagged today, so a fixture there pins it. | patch |
| B8 | `index.ts` header comment doesn't mention AD-14 | low | Stale doc. Direct fix. | patch |
| E5 | Banned `allowIn` not format-checked (`./apps/...`, typos) | low | It fails loudly (the allowed file gets flagged), and the drift test pins the real config. | reject |
| E6 / B12 | `sourceRel` wrong when the filename is relative or not under `checkoutRoot` | false | `checkoutRoot` is derived from the absolute `context.filename` by `moduleOf` (the spike confirmed absolute filenames), so it is always a prefix. | reject |
| E8 | `#` subpath imports bypass | false | No `imports` field exists. Rejected on the same grounds in 1.1b (E4). | reject |
| E9 | `require.resolve`, `module.require`, `createRequire` bypass | low | Deliberate-evasion forms. Rejected in 1.1b (E9), and there is no new evidence. | reject |
| B6 | Schema tests depend on oxlint/ajv wording | low | oxlint is pinned exactly at 1.94.0. Per V1's trace, a missing `Errors:` marker makes the reason assertion fail, not pass. | reject |
| B7 | `ci.yml` change out of scope | false | It was requested by the user and recorded as a decision in the frozen intent. | reject |
| V1 | `ubuntu-slim` only verified by hand | medium | Pre-verified. Only a real CI run can prove it, and the spec already lists the post-push check. | defer |
| B9 | Rules don't cover files outside the governed trees | false | The spec states this (Never: files outside governed trees stay ungoverned). | reject |
| B10 | `better-auth/adapters/prisma` exception unexplained | false | AD-1 states it: "`auth/` goes through Better-Auth's adapter". The spec references it. | reject |
| B11 | `RegExp` rebuilt per call; `metascraper-` edge | low | Negligible cost at this scale, and `metascraper-` isn't a real package. | reject |


## Design Notes

The path check runs before the module table because the generated client physically lives in `data/`. AD-1 grants it to `data/system` as well, and the `data/system ↛ data` row would otherwise block it.

## Verification

**Commands:**
- `pnpm vitest run --project tooling` -- expected: all cases pass.
- `pnpm check` -- expected: exit 0.

**Manual checks:**
- Remove `"data/system"` from `prisma.allowIn` **and** from the drift literal. Confirm the `data/system` → generated fixture fails, then revert.
