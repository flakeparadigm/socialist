---
title: 'Story 1.1c: Web layers and cross-package rules'
type: 'chore'
created: '2026-11-22'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'f51d913247de74a481686213eb662a17c241e2df'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-1-1b-ad-1-boundaries-and-banned-imports.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `socialist/boundaries` (Story 1.1b) only governs relative imports inside `apps/server/src`. AD-1's web layer order and its client/server separation are unenforced, and a server file can bypass the table by importing `@socialist/server/...`.

**Approach:** Extend the same rule, options and test harness to govern `apps/web/src` and `packages/shared`, and to resolve the workspace package names to their directories.

**Decision (split):** Story 1.1 is now 1.1a and 1.1b (done), 1.1c (this spec) and 1.1d. 1.1d adds the Prisma ban, the metascraper ban and the bad-config schema tests (see `deferred-work.md`).

## Boundaries & Constraints

**Always:**
- **Governed trees:** `apps/server/src`, `apps/web/src` and `packages/shared`.
  - A path's governing tree is the **last** occurrence of **any** of these segment sequences.
  - Its **checkout root** is everything before that occurrence. For example, `<repo>/apps/web/src/ui/a.ts` has checkout root `<repo>`, and `<tmp>/apps/web/src/nested/apps/web/src/ui/a.ts` has checkout root `<tmp>/apps/web/src/nested`.
  - A relative target outside the importing file's checkout root is ignored. 1.1b's `resOutsideSrc.ts` stays clean.
- **Web modules:**
  - A web module is the first folder under `apps/web/src/`.
  - Files directly in `apps/web/src/` (the TanStack entry, `routeTree.gen.ts`) are the web **root**. The root may import any layer. A layer importing a root file is an error.
  - A folder that isn't in the `web` table is an error naming it.
- **Shared:** `packages/shared/**` is one unit and may import anything inside itself.
- **Web table:** `web` is an object with exactly these keys, in this order. Each value is an array of layer-name strings:

  | Layer | May import |
  | --- | --- |
  | `routes` | `features`, `relay`, `ui`, `theme` |
  | `features` | `relay`, `ui`, `theme` |
  | `relay` | nothing |
  | `ui` | `theme` |
  | `theme` | nothing |

  Within a layer, imports are free, so features may import other features.
- **Package names:**
  - A separate pre-resolution step maps `@socialist/server`, `@socialist/web` and `@socialist/shared` (plus any subpath) to `<checkout root>/apps/server`, `apps/web` or `packages/shared` plus the subpath.
  - The bare package name, or a subpath that ends at a directory, resolves to that directory's `index.ts`.
  - The result is checked exactly like a relative target, against the **target's** tree, including the module-root and `data/system` index rules.
  - `resolveTarget` keeps returning `null` for every other bare specifier.
- **Cross-package rules:**
  - `apps/web` and `apps/server` never import each other. This covers any path in the other app, inside or outside its governed tree (`apps/server/vite.config.ts` from web is an error).
  - A path in the importer's own app but outside its governed tree is ignored, so web → `../../vite.config.ts` is clean.
  - `packages/shared` imports nothing from `apps/*`.
  - Every governed tree may import `packages/shared`.
  - Server `core` is importable from server modules only.
- **Messages:** one template per kind, all prefixed `AD-1:`:
  - Layer: `AD-1: <file> (web layer <L>) imports <target> ("<spec>"); <L> may import only <list>.` When `<L>` has no allowances, the clause ends `<L> imports no other layer.` instead.
  - Cross-package: `AD-1: <file> (<pkg>) imports <target> ("<spec>"); <pkg> may not import <other pkg>.` `<pkg>` is one of `apps/web`, `apps/server` or `packages/shared`.
  - Unmapped and root-target messages mirror 1.1b's, with "web layer" in place of "module".
- **Schema:** requires `server` and `web`. `web` has `required` and `additionalProperties: false` on its keys, and an `enum` of layer names on its values.
- **Unchanged behaviour:** the missing-options `Program` report and the `Object.hasOwn` lookups apply to every governed tree.

**Never:**
- Don't change 1.1b's server table, its relative resolution or its passing cases.
- No Prisma or metascraper rules (1.1d), no `no-restricted-imports`, and no new dependency.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Drift | `web` options vs a test literal; `WEB_LAYERS` vs its keys | Deep-equal, order included | Test fails |
| Web matrix | Generated under `<tmp>/apps/web/src/nested/apps/web/src`: every ordered layer pair, same-layer included; root → each layer; each layer → a root file; each layer and the root → `@socialist/shared` | Errors exactly where the table or the root rule forbids; shared column clean | Per pair |
| Cross-package | Web→`@socialist/server`; web→relative `server/src/core/index.ts`; web→`apps/server/vite.config.ts`; `http`→`@socialist/web/src/main.tsx`; shared→`@socialist/server`; shared→relative into `apps/web/src` | 1 error each | Asserted |
| Clean | Web→`../../vite.config.ts`; shared→`@socialist/shared/src/x.ts`; server `policy`→`@socialist/shared` | Clean | Asserted |
| Self-import | `policy`→`@socialist/server/src/data`; `ui`→`@socialist/web/src/features/x.ts`; `data`→`@socialist/server/src/data/x.ts` | Error; error; clean | Asserted |
| Unmapped web | File in `apps/web/src/hooks/`; `ui`→`../hooks/x` | Error each, naming `hooks` | Asserted |
| No options | Rule without options on one server, one web and one shared file | 1 `AD-1:` error each | Asserted |
| Real tree | Lint `apps/server`, `apps/web` and `packages/shared` | No `socialist(boundaries)` diagnostics | Asserted |

</frozen-after-approval>

## Code Map

- `tooling/oxlint-plugin-socialist/index.ts` (285 lines):
  - It exports `SERVER_MODULES`, `moduleOf`, `resolveTarget`, `isAllowed`, `Allowance` and `BoundaryOptions`.
  - `moduleOf` knows only `apps/server/src`, and its last-occurrence loop is around line 63.
  - `resolveTarget` computes the module-root index from the **source's** root (around line 100). Change that to use the target's tree.
  - `create()` returns early outside server `src`, and `check()` ignores targets outside the source's root.
  - Generalise these to a tagged location `{ tree: "server" | "web" | "shared", checkoutRoot, module, file }` rather than copying them. 1.1d's Prisma path check will reuse this package-name resolution.
- `tooling/boundaries.test.ts` (264 lines) -- holds the `AD_1` literal, the `SERVER_MODULES` check, the server matrix under `<tmp>/apps/server/src/nested/apps/server/src`, `runOxlint` (45 s timeout; real-tree targets are currently `[tmp, FIXTURES, "apps/server"]`), the fixture headers, the full-text message checks and the no-options test. Extend each.
- `.oxlintrc.json` -- `socialist/boundaries` has `{ server }`. Add `web`.
- `tooling/lint-fixtures/` -- has the 1.1b server fixtures and `apps/web/src/ui/Danger.tsx`, with checkout root `tooling/lint-fixtures`. Add mirrored `apps/web/src/…` and `packages/shared/…` fixtures.

## Tasks & Acceptance

**Execution:**
- [x] `tooling/oxlint-plugin-socialist/index.ts` -- tagged locations, package-name pre-resolution, the web table, root rules, cross-package checks, messages and schema. Export `WEB_LAYERS`.
- [x] `.oxlintrc.json` -- the `web` options.
- [x] `tooling/lint-fixtures/**` -- the hand-written cases.
- [x] `tooling/boundaries.test.ts` -- the drift literal, the web matrix, `WEB_LAYERS` equality, the extended no-options and real-tree targets, and full-text messages for one forbidden layer pair, one empty-allowance layer, one cross-package case and one unmapped web folder.

**Acceptance Criteria:**
- Given the repo, when `pnpm check` runs, then it exits 0.
- Given any one `web` entry is changed, or the rule is downgraded to `warn`, when the tests run, then they fail.
- Given 1.1b's cases, when the tests run, then they all still pass unchanged.

## Implementation Notes

- `moduleOf` returns `{ tree, checkoutRoot, module, file }`. New exports are `WEB_LAYERS`, `placeOf`, `resolvePackage` (the separate `@socialist/*` step, for 1.1d to reuse), `isLayerAllowed`, `Tree` and `Place`.
- Cross-package messages show the target relative to the checkout root (e.g. `apps/server/index.ts`) and the source relative to its tree. Web-root code is labelled `(apps/web)`.
- A file in an unmapped web layer gets only its `Program` error, as in 1.1b, so its imports aren't checked as well.
- Directories are detected lexically, so `@socialist/shared/src` resolves to `src.ts`. This is harmless, since shared is importable everywhere.
- Verified: `pnpm check` exits 0 (264 tests).
  - Removing `theme` from `ui` fails 3 tests, adding `routes` to `features` fails 2, and the rule at `warn` fails 153.
  - Real-tree probes (`ui`→`@socialist/server/src/core`, `theme`→`../features`) were reported by `pnpm lint`.
- The `meta.schema` rejection tests remain deferred to 1.1d.
- After review: in the web tree, an extensionless single segment under `src/` is a layer directory only when it is in `WEB_LAYERS`, and otherwise a root file. `pnpm check` exits 0 (278 tests). The reviewer mutations (dropping the root→root guard, narrowing directory detection to server) are now caught (2 and 1 failures).


## Spec Change Log

## Review Triage Log

Pass 1 (blind B1–B10, edge-case E1–E6, verification-gap V1–V2). Probes were run with oxlint on a temp tree.

| # | Finding | Verdict | Evidence | Route |
|---|---------|---------|----------|-------|
| B1 / E1 / E2 | Extensionless single-segment web import treated as a layer directory | high | Probe: `main.tsx` importing `./App` reports "web layer App is not in the AD-1 table". This is the normal TanStack/Vite entry pattern and would block Story 1.9. `../main` from a layer gets the unmapped-layer message instead of the root-file one. | patch |
| V1 | Web root → root file never exercised | medium | Pre-verified. No matrix entry or fixture has a root source with a root-file target. Dropping the `from !== null` guard survives. Probe: `./routeTree.gen.ts` is clean today. | patch |
| V2 | Directory-form web layer imports (`../theme`) untested | medium | Pre-verified. Narrowing `moduleRoot` to server survives. Probe: `ui` → `../theme` is clean today. | patch |
| B5 | Cross-package directions only partly covered | medium | No fixture for server→web relative, shared→server relative, or a relative import into `packages/shared` from web or server. | patch |
| B6 | Non-literal `import()`/`require()` labels untested for web and shared | low | Only the server non-literal message is asserted. The label code changed. | patch |
| B2 | Messages show `.tsx` targets as `.ts` | low | Cosmetic. The quoted original specifier is in every message. | reject |
| B3 | Bare `@socialist/web` self-import skips layer checks | low | Probe: no diagnostic. But per the spec, it resolves to `apps/web/index.ts` outside `src`, and the package has no `main` or `exports`, so the import can't resolve under tsc or Vite. | reject |
| B4 | Package resolution ignores `exports` | false | Resolution is lexical by spec. No package defines `exports` subpaths. | reject |
| B7 | Own-package imports outside the governed tree unchecked | false | The spec states this explicitly (frozen intent: own app outside its tree is ignored). | reject |
| B8 / E3 / E4 / E5 | Nested governed-tree segments let a file take the inner tree's rules | low | Probe: a file at `server/src/policy/apps/web/src/` importing `data` gets no diagnostic. It needs a deliberately named folder. Anchoring breaks the harness's intentional nesting. | reject |
| B9 | Tree-specific values loosely typed (`UNIT_NAMES.shared` = `""`, alias) | low | No named breakage. A readability-only refactor. | reject |
| B10 | Architecture doc not updated | false | AD-1 already states these rules. This story's choices are in the spec's Design Notes. | reject |
| E6 | Claim that 1.1b tests are "unchanged" is false (no-options and real-tree broadened) | false | The broadening is this spec's own matrix rows. Every 1.1b case still passes. | reject |


## Design Notes

These choices aren't in AD-1's text, so they're recorded here:
- **`apps/server → apps/web` is banned too.** AD-1's aim is preventing client/server cross-imports, and the server serves the SPA as built files.
- **AD-1's "`core/` importable everywhere"** applies within the server. Web can't reach server code at all.
- **The web root** may import any layer because TanStack's file-based router puts its entry and generated route tree there.
- **Layers may not import root files.** That keeps the root the top of the order.

## Verification

**Commands:**
- `pnpm vitest run --project tooling` -- expected: all cases pass.
- `pnpm check` -- expected: exit 0.

**Manual checks:**
- Remove `"theme"` from `ui`, confirm the tests fail, then revert.
