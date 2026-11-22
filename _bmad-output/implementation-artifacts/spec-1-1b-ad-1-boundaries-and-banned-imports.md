---
title: 'Story 1.1b: AD-1 server module boundaries'
type: 'chore'
created: '2026-11-22'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '8126b9ee38d4f835538f8b9faadc31d1fd1f0cbc'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Story 1.1a's gate runs Oxlint with only `react/no-danger`, and nothing tests that rule. AD-1's server module boundaries are not enforced, so later stories could reach the DB or network around policy with CI green.

**Approach:** Add a local Oxlint JS-plugin rule, `socialist/boundaries`. It resolves every relative import in `apps/server/src` to its target module and checks it against the AD-1 table, held in its options in `.oxlintrc.json`. Tests compare those options to a literal copy of AD-1, lint the full module-by-module matrix, and lint hand-written edge-case fixtures (including `react/no-danger`) through the real `oxlint --format json`.

**Decision (split):** Story 1.1 is now 1.1a (done), 1.1b (this spec) and 1.1c. 1.1c covers web layers, cross-package rules, the Prisma ban (including AD-1's "Prisma client" and "Better-Auth's adapter" entries) and the metascraper ban (see `deferred-work.md`). It extends this rule and harness.

## Boundaries & Constraints

**Always:**
- **Governed files:** only files under `apps/server/src/`. When the path segment appears more than once (fixtures nest it), the last occurrence wins. Files elsewhere, including `apps/server` tests outside `src`, get no `socialist(boundaries)` diagnostics.
- **Module identity:** the first folder under `src/`, except that `data/system/**` (the exact segment) is the module `data/system`. A file directly in `src/` is outside every module and is an error.
- **Checked forms:**
  - `import`, `import type`, `export … from` and `export * from`
  - dynamic `import()` and `require()`
  - `import x = require()`
  - `import("…")` types
- **Specifier resolution:**
  - Relative specifiers resolve lexically against the importing file, with no filesystem lookup.
  - `.js`, `.ts`, `.tsx` and `.mts` all normalise to `.ts`, extensionless counts as `.ts`, and a bare directory counts as `index.ts`.
  - A relative target outside `apps/server/src` is ignored.
  - Bare specifiers (`hono`, `node:fs`, `@socialist/*`) are ignored here. 1.1c governs packages.
  - A non-literal `import()` or `require()` argument is an error. A template literal without expressions counts as a literal.
- **Rules:**
  - Imports within a module are allowed.
  - `core` may be imported from every module.
  - `core` imports no other module.
  - A file in an unmapped module is reported once on `Program`, and an import into an unmapped module is an error. Both name the module.
  - Messages start with `AD-1:` and name the source, the target and the rule broken.
- **Options:** one key per module, in AD-1 row order:

  | Module | May import |
  | --- | --- |
  | `http` | `graphql`, `auth`, `services`, `data/system` |
  | `graphql` | `services`, `data` |
  | `services` | `auth` (only `auth/index.ts`, `auth/verifyPassword.ts`), `data`, `data/system`, `policy`, `previews`, `media` |
  | `auth` | `data/system` |
  | `previews` | `fetch`, `media`, `data`, `data/system` |
  | `data` | `policy` |
  | `data/system` | `policy` |
  | `policy`, `fetch`, `media`, `core` | nothing |
  | `cli` | `auth`, `data/system` |

  AD-1's `auth.api.*` is read as `auth/index.ts`, the module entry that exports the Better-Auth instance. File allowances match the exact path inside the module, so `auth/sub/index.ts` is not `index.ts`. `meta.schema` rejects unknown option keys and unknown module names.

**Never:**
- No `no-restricted-imports` or `#` aliases, and no runtime dependency. The only new devDependency is `@oxlint/plugins` 1.94.0 (types), added to the catalog.
- No web, cross-package, Prisma or metascraper rules (1.1c).
- Don't relax any 1.1a gate.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Table drift | `.oxlintrc.json` options vs the test's literal AD-1 table | Deep-equal | Test fails on any difference |
| Full matrix | Generated: for every ordered module pair, one file in the source module importing `../<target>/index.ts` | Exactly 1 `socialist(boundaries)` error when the table forbids the pair, else 0 | Asserted per pair |
| Auth file allowance | `services` → `../auth`, `../auth/index.ts`, `../auth/verifyPassword.js` / `../auth/config.ts`, `../auth/sub/index.ts` | Clean ×3 / error ×2 | Asserted |
| Import forms | `policy→data` via each checked form; `import(variable)` | Exactly 1 error each | Asserted |
| Resolution | `data→./system/x`; `data/system→../x`; `data/systemx/` file; in-module `../`; target outside `src` | Error; error; module `data` (clean in-module); clean; clean | Asserted |
| Unmapped | File in `src/jobs/` with no imports; file directly in `src/`; `services→../jobs/x` | Error each, naming the module | Asserted |
| Raw HTML | `dangerouslySetInnerHTML` in `tooling/lint-fixtures/apps/web/src/ui/Danger.tsx` | `react(no-danger)` at error severity | Asserted |

</frozen-after-approval>

## Code Map

- `.oxlintrc.json` -- has `plugins` (incl. `react`), `react/no-danger` and `ignorePatterns`. Add `jsPlugins` and the rule. Row comments are optional; the drift test is the source of truth.
- `package.json` -- `lint` is `oxlint`; add `--ignore-pattern 'tooling/lint-fixtures/**'`. Add the `@oxlint/plugins` devDependency via `catalog:`. `pnpm-workspace.yaml` catalog gets `"@oxlint/plugins": 1.94.0`.
- `tsconfig.json` (root) -- includes `tooling/**/*.ts`. Exclude `tooling/lint-fixtures/**`.
- `vitest.config.ts` -- the `tooling` project already covers `tooling/**/*.test.ts`.
- Spike: an Oxlint 1.94 `.ts` JS plugin on Node 26 gets `context.options[0]` and the absolute `context.filename`. It reports `code: "socialist(boundaries)"`, `severity: "error"` in `--format json`, and oxlint exits 1 when it finds errors.
- 1.1a continuity: `pnpm check` = lint → fmt:check → typecheck → test. There are 11 top-level server module folders plus nested `data/system`. Oxfmt checks fixtures, so keep them formatted. `pnpm install` needs to run outside the sandbox.

## Tasks & Acceptance

**Execution:**
- [x] `tooling/oxlint-plugin-socialist/index.ts` -- the rule. Pure helpers (`moduleOf(path)`, `resolveTarget(from, spec)`, `isAllowed(opts, from, to)`) are exported for reuse by 1.1c.
- [x] `.oxlintrc.json`, `package.json`, `pnpm-workspace.yaml`, `tsconfig.json` -- per the Code Map. Run `pnpm install` to update the lockfile.
- [x] `tooling/lint-fixtures/**` -- hand-written matrix fixtures at mirrored paths, each starting `// expect: clean` or `// expect: <code> x<count>`.
- [x] `tooling/boundaries.test.ts` -- table drift; generates the full-matrix files into an OS temp dir as `<tmp>/apps/server/src/<module>/…`; runs `node_modules/.bin/oxlint -c <repo>/.oxlintrc.json --format json` from the repo root via `spawnSync` over the temp dir and `tooling/lint-fixtures`. Accept exit 0 or 1 only. Fail on any other exit, a crash or unparseable JSON. Match files by normalised absolute path, and assert exact counts of `socialist(boundaries)` and `react(no-danger)` per file.

**Acceptance Criteria:**
- Given the repo, when `pnpm check` runs, then it exits 0 and the real tree has no `socialist(boundaries)` diagnostics.
- Given the rule is downgraded to `warn` or removed, or one table entry is changed, when the tests run, then they fail.

## Implementation Notes

- Plugin at `tooling/oxlint-plugin-socialist/index.ts` exports `SERVER_MODULES`, `moduleOf`, `resolveTarget` and `isAllowed` for 1.1c. Types come from `@oxlint/plugins` 1.94.0.
- With no filesystem lookup, a target is a directory (`index.ts`) when the specifier ends in `/`, `.` or `..`, or names a module root (`../auth`, or `./system` from `data`). Any other extensionless path becomes `<name>.ts`. This fails closed for the auth file allowance.
- A file in an unmapped module or directly in `src/` gets only the `Program` error. Its imports are not checked as well, which keeps the per-file count at 1.
- `.oxlintrc.json` has no row comments, so the drift test can `JSON.parse` it. The drift test also checks key order and severity.
- The harness runs 29 hand-written fixtures plus 144 generated module pairs in an OS temp dir, and lints the real `apps/server`, all in one `spawnSync` oxlint run.
- Verified: `pnpm check` exits 0 (185 tests). The tests fail on each of these mutations: the rule set to `warn` (121 failures), the rule removed (123), `media` dropped from `previews` (2), `data/system` added to `graphql` (2), and `react/no-danger` set to `warn` (3).


## Spec Change Log

## Review Triage Log

Pass 1 (edge-case E1–E12, blind B1–B11, verification-gap V1–V3 plus others):

| # | Finding | Verdict | Evidence | Route |
|---|---------|---------|----------|-------|
| E1 | `m in opts.server` treats prototype keys (`constructor`) as mapped | low | `in` sees inherited keys of the parsed options object, so a `src/constructor/` folder would skip the unmapped report or throw in `isAllowed`. `Object.hasOwn` is a direct fix. | patch |
| E2 | Windows drive paths break `posix.resolve` | low | CI is Ubuntu and dev is macOS. The fix adds drive-letter handling for an unlikely case. | reject |
| E3 / V-o2 | Absolute (`/…`) and `file:` specifiers treated as bare, bypassing AD-1 | medium | `resolveTarget` returns `null` for anything not starting `.`. `import "/…/apps/server/src/data/x.ts"` gets no diagnostic. | patch |
| E4 | `#` subpath / tsconfig-paths aliases bypass | false | No `imports` field and no `paths` exist. Bare specifiers, `#` included, are 1.1c's scope. | reject |
| E5 / B6 / V2 | Extension normalisation incomplete (`.mjs`/`.cjs`/`.cts`/`.jsx`) and untested (`.tsx`/`.mts`/extensionless) | medium | `CODE_EXT` is `(js\|ts\|tsx\|mts)`. A mutation narrowing it, or dropping the extensionless `.ts` append, passed all tests. Legal `services→auth` imports would then false-error. | patch |
| E6 | `../auth/sub` resolves to `sub.ts`, not `sub/index.ts` | low | Fails closed, and no allowance names a nested directory. Fixing it needs a filesystem lookup, which the spec excludes. | reject |
| E7 / B3 | Extensionless root-level file misreported as an unmapped module | low | It still errors, and only the message differs. A file and a folder can't be told apart lexically. | reject |
| E8 / B2 | Rule with no options silently does nothing | low | `create()` returns `{}`. The drift test pins this repo's config, but `"socialist/boundaries": "error"` alone would disable enforcement. A `Program` report is a direct fix. | patch |
| E9 / B4 | `createRequire`/`module.require` missed; shadowed `require` false-positives | low | These are deliberate-evasion and rare forms. Covering them needs scope analysis. Lint is a guard rail, not a sandbox. | reject |
| E10 | `spawnSync` without timeout can hang CI | low | A sync spawn blocks the `beforeAll` timer. The CI job's 15-min timeout bounds it, but adding `timeout` is a direct fix. | patch |
| E11 | CRLF fixture headers break the header regex | low | `split("\n")` leaves `\r` on Windows checkouts. `/\r?\n/` is a direct fix. | patch |
| E12 | "Real tree clean" assertion could pass vacuously | false | `pnpm lint` lints `apps/server` on its own, and a probe import failed there. | reject |
| B1 | Case-variant `./System/x` bypasses `data→data/system` | false | Typecheck rejects mismatched casing (TS1261, checked with a probe), so `pnpm check` fails. | reject |
| B5 / V1 | Template literal with `${}` never tested | medium | Pre-verified: dropping the `expressions.length === 0` guard passed all tests, so an interpolated `import()` could reach any module. | patch |
| B7 | Message content barely asserted | low | Only the `AD-1:` prefix and the unmapped messages are checked. The spec requires source, target and rule. Adding assertions is test-only. | patch |
| B8 | Fixtures ignored only by the `lint` CLI flag | low | Editor/LSP noise is confined to the fixture folder, which is expected. A nested config would change the harness. | reject |
| B9 | `SERVER_MODULES` not checked against the test's table | low | A schema/table mismatch would show only as a confusing config rejection. One assertion fixes it. | patch |
| B10 | Temp dir created at collection time; `.//index.ts` specifier | low | The leak happens only on filtered runs into the OS temp dir, and the specifier resolves correctly. | reject |
| B11 | Spec file name mentions banned imports | low | The fix edits this build's spec. The Intent's split decision already explains it. | reject |
| V3 | `meta.schema` rejection untested | medium | Pre-verified: removing `additionalProperties`/`enum` passed. The drift test pins the current config, and 1.1c extends the schema. | defer (1.1c) |
| V-o1 | "Last `apps/server/src` occurrence wins" not exercised | low | A first-occurrence mutation passed. Nesting the generated tree under a second `apps/server/src` segment is a test-only fix. | patch |


## Design Notes

```jsonc
"socialist/boundaries": ["error", { "server": {
  "http": ["graphql", "auth", "services", "data/system"],
  "services": [{ "module": "auth", "files": ["index.ts", "verifyPassword.ts"] },
               "data", "data/system", "policy", "previews", "media"],
  "policy": [], "core": [] /* … */ } }]
```

Unmapped modules and files at the `src/` root are errors so the table can't fall behind the code. Story 1.2's entry point therefore lives in a mapped module (for example `http/`).

## Verification

**Commands:**
- `pnpm vitest run --project tooling` -- expected: all cases pass.
- `pnpm check` -- expected: exit 0.

**Manual checks:**
- Set the rule to `warn`, then remove `"media"` from `previews`, and confirm the tests fail each time. Revert.
