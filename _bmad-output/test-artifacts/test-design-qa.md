---
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-11-22'
workflowType: 'testarch-test-design'
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-socialist-2026-10-18/prd.md
  - _bmad-output/planning-artifacts/architecture/architecture-socialist-2026-11-22/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/epics.md
  - _bmad-output/test-artifacts/test-design-architecture.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/test-levels-framework.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/test-priorities-matrix.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/test-quality.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/nfr-criteria.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/playwright-cli.md
---

# Test Design for QA: SociaList v1

**Purpose:** The test execution recipe: what to test, at which level, and what the tests need from the code.

**Date:** 2026-11-22
**Author:** BMad TEA (Master Test Architect)
**Status:** Draft
**Project:** socialist

**Related:** `test-design-architecture.md` holds the full risk register (R-001 to R-028), the blockers TC-1 to TC-7 and the mitigation plans.

---

## Executive Summary

**Scope:** SociaList v1, epics E1–E11. The developer writes the tests. There is no separate QA role.

**Risk summary:**

- Total risks: 28 (5 high ≥6, 19 medium, 4 low)
- Critical categories: SEC (authorization, auth, SSRF) and DATA (the sign-up transaction)

**Coverage summary** (scenario rows; many expand into several cases, e.g. P0-002 runs once per Node type):

- P0: ~14 (authz, escalation, sign-up integrity, SSRF, cross-user data)
- P1: ~33 (auth lifecycle, the domain rules behind core journeys, headers, key UI flows)
- P2: ~22 (secondary flows, ops, accessibility, cut-tier features)
- P3: ~6 (cosmetic, benchmarks)
- **Total:** ~75 rows (~3–5.5 weeks for one developer)

P0 is ~19% of rows, above the usual <10%, because the PRD makes "friends' data security the top priority" and every P0 row is an authz or integrity guarantee with no workaround.

---

## Not in Scope

| Item | Reasoning | Mitigation |
| ---- | --------- | ---------- |
| **Contract testing (Pact)** | One repo and one SDL (`packages/shared/schema`), read by the Relay compiler and server codegen | CI drift checks (AD-16) |
| **Load or stress testing beyond a burst** | NFR-10 is a footprint constraint for ≤50 Users, not a throughput SLA | Story 1.16 RSS baseline plus a weekly burst script |
| **Backup and restore, failover, zero downtime** | The deployer's job; downtime and restore-from-backup accepted (AD-16, PRD §5.2) | None needed |
| **Better-Auth internals (hashing algorithm, cookie signing)** | Library-owned | Assert outcomes only: hash not plaintext, cookie attributes |
| **Third-party sites' preview metadata quality** | Out of our control; missing data renders as a plain link (FR-22) | Stub fetcher fixtures cover "no metadata" |
| **Deferred features** (live updates, passkeys, Telegram bot, uploads) | Architecture §Deferred | None |

---

## Dependencies & Test Blockers

### Backend/Architecture Dependencies (Pre-Implementation)

1. **TC-1 Clock control.** Story 1.3. Tests need to move time for Invite expiry, sliding sessions, `items30d`, the sweep, the 1 h media grant and rate-limit windows. Without it those rows either can't run or need real waits.
2. **TC-2 `test/seed` module.** Stories 1.3 and 1.10. Seeds Users, Friendships, shared Lists, access rows and Items through `data/`, for both the DB tier and Playwright global setup. Without it, Contributor E2E flows can't be set up.
3. **TC-4 Rate-limit isolation.** Story 1.8. Gives each worker its own client IP through a test `TRUSTED_PROXIES`, plus a reset helper. Without it, parallel sign-ins hit 429.
4. **TC-5 Race helper.** Story 1.3. Holds a row lock on connection A and asserts that connection B blocks, then releases. Without it, the race standing suites are vacuous (R-025).
5. **TC-3 / TC-6 Injectable fetcher and autofill floor.** Stories 8.1 and 8.6, before any preview test.
6. **NFR numbers.** The rate-limit attempts and window, and the `safeFetch` body caps, before Stories 1.8 and 1.15.

### Test Infrastructure Setup (Pre-Implementation)

1. **Factories** (in `test/seed`, built on `data/`): `user()`, `friendPair()`, `list({ visibility, access })`, `item({ author, list, state })`, `invite({ expiresAt })`. Values are randomized, and usernames are unique per worker.
2. **Personas fixture:** `owner`, `contributor` (Friend and on the access list), `friendNotOnList`, `exFriend` (stale access row), `stranger`, `admin`, `anon`. The authz template runs every Node and field against this matrix.
3. **Environments:**
   - Local: Docker Compose MariaDB 12.3; `pnpm test` (DB-free) and `pnpm test:db`.
   - CI: one MariaDB per run, migrated once, with a database per Vitest worker. Playwright runs against the built image with the test DB.
   - Staging: none. Production is the builder's box, with a manual real-device checklist per release.

**Example (Playwright real-stack tier, playwright-utils):**

```typescript
import { test } from '@seontechnologies/playwright-utils/api-request/fixtures';
import { expect } from '@playwright/test';

test('@P0 @API @Security stranger node(id) is byte-identical to a missing id', async ({ apiRequest }) => {
  // listId and the stranger's cookie come from test/seed in global setup
  const query = 'query($id: ID!) { node(id: $id) { id } }';
  const headers = { cookie: process.env.STRANGER_COOKIE!, 'x-graphql-yoga-csrf': '1' };

  const forbidden = await apiRequest({
    method: 'POST', path: '/graphql', headers,
    body: { query, variables: { id: process.env.OWNER_LIST_ID } },
  });
  const missing = await apiRequest({
    method: 'POST', path: '/graphql', headers,
    body: { query, variables: { id: process.env.UNUSED_LIST_ID } },
  });

  expect(forbidden.status).toBe(missing.status);
  expect(JSON.stringify(forbidden.body)).toBe(JSON.stringify(missing.body));
});
```

The DB-tier version of the same check runs in Vitest through `app.request('/graphql', …)` against the worker database. That is where most authz rows live (AD-17). Playwright keeps only the real-stack auth, share and CSP flows.

---

## Risk Assessment

### High-Priority Risks (Score ≥6)

| Risk ID | Category | Description | Score | QA Test Coverage |
| ------- | -------- | ----------- | ----- | ---------------- |
| **R-001** | SEC | Read skips its viewer-scoping builder | **6** | P0-001, P0-002, P0-004, P0-014, P1-031 |
| **R-002** | SEC | Owner-only field leak | **6** | P0-005, P0-006, P1-021 |
| **R-004** | SEC | Admin escalation through auth routes or the sign-up body | **6** | P0-007, P1-020, P1-026 |
| **R-005** | DATA | Sign-up transaction integrity (OI-1) | **6** | P0-008, P0-009, P1-001, P1-019, P1-023 |
| **R-007** | SEC | SSRF through preview fetch | **6** | P0-010, P1-027 |

### Medium/Low-Priority Risks

| Risk ID | Category | Description | Score | QA Test Coverage |
| ------- | -------- | ----------- | ----- | ---------------- |
| R-003 | SEC | Non-identical not-found | 4 | P1-007, P1-008 |
| R-006 | SEC | Access race / private List with access | 4 | P0-012, P1-030 |
| R-008 | SEC | Stored XSS | 3 | P1-010, P1-011, P1-012 |
| R-009 | SEC | Unfriend residual access | 3 | P0-011, P2-006 |
| R-010 | SEC | Preview image oracle | 4 | P1-008, P2-011 |
| R-011 | SEC | Throttling bypass | 4 | P1-004 |
| R-012 | SEC | Session lifecycle | 4 | P1-002, P1-003, P1-005 |
| R-013 | SEC | Cross-user client data | 4 | P0-013, P2-017 |
| R-014 | BUS | Optimistic updater divergence | 4 | P1-021, P1-024, P2-003 |
| R-015 | DATA | Cascade errors | 3 | P1-017 |
| R-016 | DATA | Friendship pair integrity | 4 | P1-015, P1-016 |
| R-017 | SEC | Lists-index order leak | 4 | P1-014 |
| R-018 | PERF | Footprint | 4 | P1-029, P3-006 |
| R-019 | TECH | Toolchain wiring (OI-4) | 4 | P1-033 |
| R-020 | BUS | Share parsing variance | 4 | P1-025, P2-016 |
| R-021 | BUS | iOS Safari gaps | 4 | P1-028, P2-022 |
| R-022 | OPS | Deploy misconfiguration | 2 | P2-012, P2-013, P2-014, P2-015 |
| R-023 | SEC | Secrets in logs | 3 | P1-032 |
| R-024 | SEC | Account change guards | 3 | P1-006 |
| R-025 | TECH | Race suites vacuous | 4 | P0-008, P0-012 (TC-5), weekly burn-in |
| R-026 | BUS | Item state transitions | 2 | P1-013 |
| R-027 | SEC | Open redirect | 2 | P1-022 |
| R-028 | PERF | Autofill latency floor | 1 | P2-011 |

---

## NFR Test Coverage Plan

| NFR Category | Requirement / Threshold | Planned Validation | Tool / Level | Evidence Artifact | Priority |
| ------------ | ----------------------- | ------------------ | ------------ | ----------------- | -------- |
| Security: authz | NFR-1, NFR-2, NFR-8 | Persona-matrix authz template per type and field; byte-identical not-found | Vitest DB tier; audience CI check | CI JUnit for `test:db`; audience-check log | P0 |
| Security: auth | NFR-3, NFR-4, NFR-9, FR-39 | Escalation, sign-up, sliding-session and proxy-spoof standing suites | Vitest DB tier | CI JUnit | P0/P1 |
| Security: content and headers | NFR-5, NFR-6 | Exact CSP and header test; Playwright first-load CSP check; XSS payload rendering | Vitest (Hono), Playwright, RTL | CI JUnit, Playwright report | P1 |
| Security: SSRF | NFR-7, ~8 s deadline, body cap (UNKNOWN) | SSRF standing suite with DNS stubs | Vitest DB-free | CI JUnit | P0 |
| Performance / capacity | NFR-10, 1 vCPU / 1.5 GB | Idle and peak RSS during a scripted burst | Node script in the image | `docs/ops` baseline notes (Story 1.16) | P1 |
| Reliability | `/healthz`, SIGTERM drain, config validation | Integration tests | Vitest | CI JUnit | P2 |
| Maintainability | AD-1 boundaries, drift checks | Lint fixtures; drift checks | Oxlint, Relay compiler, codegen | CI logs | P1 |

**Missing thresholds or evidence sources:** rate-limit attempts and window, per-IP limits, `safeFetch` body caps, the RSS budget and latency targets are all UNKNOWN (see the architecture doc). There is no coverage tool configured yet. Add Vitest coverage (v8) for the server tiers.

---

## Entry Criteria

- [ ] TC-1, TC-2, TC-4 and TC-5 in place (Epic 1)
- [ ] The MariaDB harness (Story 1.3) runs locally and in CI
- [ ] NFR threshold numbers decided for rate limits and body caps
- [ ] OI-1, OI-2, OI-3 and OI-4 settled in their E1 stories
- [ ] Each story's authz template rows written before its resolver (AD-17)

## Exit Criteria (per epic and for v1)

- [ ] All P0 rows passing. All seven standing suites green.
- [ ] P1 ≥95% passing, with any failure triaged and accepted in writing
- [ ] No open SEC or DATA defect of any severity on a Core-tier epic
- [ ] Server `policy/`, `data/` and `services/` line coverage ≥80%. Web coverage is advisory.
- [ ] The NFR-10 baseline is recorded and fits
- [ ] The manual real-device checklist is done for the release

---

## Test Coverage Plan

**IMPORTANT:** P0/P1/P2/P3 = **priority and risk level** (what to focus on if time-constrained), NOT execution timing. See "Execution Strategy" for when tests run.

Levels: **Unit** = DB-free Vitest · **API-DB** = GraphQL or HTTP through `app.request` on MariaDB · **API** = Hono/Yoga with no DB · **Component** = RTL + Relay mock environment · **E2E** = Playwright real stack · **E2E-stub** = Playwright with a network stub · **Static** = lint or CI check.

### P0 (Critical)

**Criteria:** Critical business, security, data-integrity, or compliance impact with no safe workaround. Risk score is supporting evidence and is not a required condition.

| Test ID | Requirement | Test Level | Risk Link | Notes |
| ------- | ----------- | ---------- | --------- | ----- |
| **P0-001** | `visibleLists` persona matrix: Owner, stranger, access-listed Friend, ex-Friend with a stale row, private List with a stale row (FR-12, FR-19) | API-DB | R-001 | Story 1.6; extended for shared-limited in E7 |
| **P0-002** | AD-17 per-type template for List, Item, User, FriendRequest and Invite: stranger `node(id)`, nested, ID guessing, no session, Contributor mutation payload | API-DB | R-001, R-003 | Written before each resolver |
| **P0-003** | Write predicate truth table: `canAddToList`, `canEditItem` (author only, not archived), `canDeleteItem` (archived = Owner only), `canSetItemState`, `canReact`, `canManageList` | Unit | R-001 | Pure functions, every row of the table |
| **P0-004** | Each mutation rejects an unauthorized viewer with `NOT_FOUND`, before validation and after `FOR UPDATE` | API-DB | R-001 | One case per mutation; logic is in P0-003, this row checks the wiring |
| **P0-005** | `OWNER`, `SELF` and `ADMIN` fields are `null` or absent for other personas, including in mutation payloads; `email` only on `Viewer` and Admin rows | API-DB | R-002, R-024 | Driven from `policy/fields.ts` |
| **P0-006** | A Contributor's List payload and order are byte-identical whether Items are Read or Unread | API-DB | R-002 | Story 6.1 differential test |
| **P0-007** | Admin-escalation standing suite: blocked plugin actions, every blocked `/api/auth/*` path and normalization variant, `role` in the sign-up body | API-DB | R-004 | Story 1.5 |
| **P0-008** | Sign-up standing suite: forbidden body keys, mismatched `displayUsername`, forced `linkAccount` failure keeps the Invite and creates no User, concurrent Invite use gives exactly one success | API-DB | R-005, R-025 | Uses TC-5 for the concurrency case |
| **P0-009** | Expired, used, deleted and unknown Invites are indistinguishable: `inviteIsValid` false and sign-up gives the shared 404 | API-DB | R-005, R-003 | Expiry needs TC-1 |
| **P0-010** | SSRF standing suite: loopback, private, link-local, metadata, IPv6-mapped, IP literals, private DNS, rebinding, redirect-to-private, the 6th redirect, size cap, deadline, content type | Unit | R-007 | DNS stubbed; Story 1.15 |
| **P0-011** | Unfriend in one transaction: both Friendship and `ListAccess` gone in both directions, pointers nulled, `removedListIds` correct | API-DB | R-009 | Story 4.10 |
| **P0-012** | Access standing suite: a concurrent set-private and add-access never leaves a private List with access | API-DB | R-006, R-025 | TC-5 |
| **P0-013** | After sign-out, nothing of the previous User shows, including on an offline reload | E2E | R-013 | Stories 1.12, 1.14; Chromium |
| **P0-014** | Signed out, every operation except a bare `inviteIsValid` gives `UNAUTHENTICATED` | API | R-001 | Yoga plugin; Story 1.4 |

**Total P0:** ~14 rows

### P1 (High)

**Criteria:** Core, frequent, or complex behavior with material user reach and a limited workaround. Risk score is supporting evidence and is not a required condition.

| Test ID | Requirement | Test Level | Risk Link | Notes |
| ------- | ----------- | ---------- | --------- | ----- |
| **P1-001** | `create-admin`: hashed password, a second run is rejected, a forced failure rolls back (OI-1) | API-DB | R-005, R-004 | Story 1.7 |
| **P1-002** | Sign-in cookie attributes (HttpOnly, Secure, Lax, 30 d); sign-out revokes the session | API-DB | R-012 | Story 1.8 |
| **P1-003** | Sliding-session standing test: the cookie extends after `updateAge`, and the session expires after 30 idle days | API-DB | R-012 | TC-1 |
| **P1-004** | Rate limit returns 429; proxy-spoof standing test | API-DB | R-011 | TC-4; numbers UNKNOWN |
| **P1-005** | Admin reset: random password, sessions revoked, returned once, absent from logs | API-DB | R-012, R-023 | Story 5.5 |
| **P1-006** | Username and password changes need `verifyPassword`; `EMAIL_TAKEN`; email trimmed and lowercased | API-DB | R-024 | Stories 5.1–5.3 |
| **P1-007** | `NOT_FOUND` byte-identical for missing, forbidden, malformed and wrong-type IDs; error `extensions` carry only code and `viewerId` | API | R-003 | TC-7 |
| **P1-008** | `/media`: allowed only through `itemById` or the 1 h grant; denied and missing give the identical 404; fixed headers | API-DB | R-010, R-003 | Story 8.3; TC-1 for grant expiry |
| **P1-009** | Transport guard: 405/415, batching and multipart off, armor limits (15/10/2000), CSRF header required | API | R-001 | Story 1.4 |
| **P1-010** | Exact AD-15 CSP and the secure-header set on every response type | API | R-008 | Story 1.2 |
| **P1-011** | No CSP violations on first load, on the 404, List and Add Item pages | E2E | R-008 | Story 1.10 |
| **P1-012** | XSS payloads in a title, username, List name and preview title render as text; scheme validator table (`javascript:`, `data:`, `vbscript:`, mixed case, whitespace) | Unit + Component | R-008 | Validator in Unit, rendering in Component |
| **P1-013** | State transitions: initial Read by author, Done sets Read, undone leaves Read, edits keep state, unarchive keeps `createdAt` | API-DB | R-026 | AD-4; E6 |
| **P1-014** | Lists-index standing tests: Owner (archived included), shared-open, shared-limited Contributor | API-DB | R-017 | Stories 2.6, 4.7, 6.7, 7.1 |
| **P1-015** | Friend requests: send, cancel, accept, decline; a reverse send accepts; unique violation retries once; self, Friend or duplicate gives `UserError` | API-DB | R-016 | Stories 4.3, 4.5 |
| **P1-016** | Friendship `CHECK` and unique pair index, or the `data/friendship` fallback (OI-2) | API-DB | R-016 | Story 1.6 |
| **P1-017** | Cascades: User delete (Items to "deleted user", Lists, Friendships, requests, access, Reactions, Invites), Admin undeletable, List delete | API-DB | R-015 | Stories 2.5, 5.6 |
| **P1-018** | `createItems` to N Lists is all-or-nothing, checks `canAddToList` per List, sets `lastAddedListId` to the first | API-DB | R-001 | Story 2.9 |
| **P1-019** | `onboarding.ensure` is idempotent and re-runs on session resolve when `onboardedAt` is null | API-DB | R-005 | Story 1.6 |
| **P1-020** | Invites: Admin-only create, list and delete; 7-day expiry; deleted on use; URL from `PUBLIC_BASE_URL` | API-DB | R-004 | Stories 3.2, 3.3 |
| **P1-021** | Optimistic updaters: exact revert plus toast on error; `OWNER` fields written only when `viewerIsOwner` | Component | R-014, R-002 | One test per updater file |
| **P1-022** | `safeRedirect` table (`//evil`, `/\evil`, absolute, `javascript:`); signed-out deep link → sign-in → back to it | Unit + E2E | R-027, R-013 | Story 1.11 |
| **P1-023** | Invite link → sign-up → first List page, already Friends with the Admin | E2E | R-005 | Story 3.6 |
| **P1-024** | Add Item: List pre-selection (FR-32), where you land after adding (FR-20), "no lists available", the new Item appears without a reload (FR-33) | Component | R-014 | Stories 2.6, 2.8, 2.9 |
| **P1-025** | `parseShare` table from captured Android payloads: URL in `url`, URL inside `text`, no URL, extra text | Unit | R-020 | Story 9.1 |
| **P1-026** | `Query.admin` is null for non-Admins; live user stats (`itemsTotal`, `items30d`, `listsOwned`) | API-DB | R-004 | Story 5.4; TC-1 for the 30-day window |
| **P1-027** | `ensurePreview`: upsert on `previewKey`, single flight, max 2 concurrent, `TRANSIENT` stored, WebP ≤800 px / ≤200 KB, atomic write | API-DB | R-007, R-018 | TC-3 stub fetcher |
| **P1-028** | Browser smoke on Chromium, Firefox, WebKit and a mobile viewport: sign in, add an Item, open a List | E2E | R-021 | FR-36 |
| **P1-029** | Resource baseline: idle and peak RSS within NFR-10 | Perf script | R-018 | Story 1.16; re-run in E8 |
| **P1-030** | Visibility switching: private clears access, shared↔shared keeps it, `PRIVATE_HAS_NO_ACCESS`, Friends only | API-DB | R-006 | Story 4.6 |
| **P1-031** | AD-1 lint fixtures fail for each forbidden import; `dangerouslySetInnerHTML` and the metascraper import ban | Static | R-001, R-008 | Story 1.1 |
| **P1-032** | Log capture: no password, cookie, `authorization`, `set-cookie`, reset payload or query string | API | R-023 | Story 1.2 |
| **P1-033** | Toolchain wiring: a Relay mock-environment test runs and the `loadQuery` ref is disposed on navigation (OI-4) | Component | R-019 | Story 1.9 |

**Total P1:** ~33 rows

### P2 (Medium)

**Criteria:** Secondary behavior with narrower user reach and an acceptable workaround. Risk score is supporting evidence and is not a required condition.

| Test ID | Requirement | Test Level | Risk Link | Notes |
| ------- | ----------- | ---------- | --------- | ----- |
| **P2-001** | Toast (`role: status`), skeleton and load-error components | Component | R-014 | Story 1.13 |
| **P2-002** | Shared 404 variants (signed in, signed out) | Component | R-003 | Story 1.9 |
| **P2-003** | Archive plus Undo puts the card back next to its old neighbour | Component | R-014 | Story 6.6 |
| **P2-004** | `reactionGroups` / `applyReaction`: emoji-set order, retired emoji last, viewer last; add validates, remove doesn't | Unit | R-002 | Story 10.1 |
| **P2-005** | Reactions API: once per emoji per User, counts visible to everyone who can see the Item | API-DB | R-002 | `users` audience is covered by P0-005 |
| **P2-006** | Home page choice and its silent fallback when the List goes away (FR-37, FR-38) | API-DB | R-009 | E11 |
| **P2-007** | Four Profile variants and their buttons | Component | R-001 | Story 4.1 |
| **P2-008** | Friends page sections, alphabetical order, badge count and its accessible name | Component | R-014 | Story 4.4 |
| **P2-009** | Unread dot as a button; link-open deferral (`click`, `auxclick`, `visibilitychange`, 300 ms) | Component | R-026 | Stories 6.2, 6.3 |
| **P2-010** | Sweep: deletes unreferenced previews older than 24 h, unlinks their files after commit, removes orphan files, retries `TRANSIENT` once | API-DB | R-010 | TC-1; Story 8.7 |
| **P2-011** | `resolveLinkPreview` never errors, never answers before the floor, rate-limited | API | R-010, R-028 | TC-6; one test with the real 1 s floor |
| **P2-012** | Invalid env exits non-zero and names the key, never the value | API | R-022 | Story 1.2 |
| **P2-013** | `/healthz` 200 with the DB up, 503 with it down | API-DB | R-022 | Story 1.2 |
| **P2-014** | Binary-collation baseline (`Bob` vs `bob`); username uniqueness ignores case; old profile URL 404s after a rename | API-DB | R-022 | Stories 1.3, 5.3 |
| **P2-015** | SIGTERM drains in-flight requests, then closes the pool | API | R-022 | Story 1.2 |
| **P2-016** | Share route: filled-in modal, and signed-out share → sign in → filled-in form | E2E | R-020 | Stories 9.2, 9.4; Chromium |
| **P2-017** | A second tab reloads on `auth-changed` | E2E | R-013 | Story 1.11 |
| **P2-018** | Shared validators match on client and server: username pattern, password min, length limits | Unit | R-024 | AD-8 |
| **P2-019** | axe scan of key pages; 320 px width with no sideways scroll; Escape closes the top overlay | E2E-stub | R-021 | UX-DR28 |
| **P2-020** | List settings modal: the Private warning names who loses access; the no-Friends state | Component | R-006 | Story 4.6 |
| **P2-021** | Archived items page is Owner-only (shared 404 for everyone else); archived Items locked for edit | API-DB | R-002 | Stories 6.7, 6.8 |
| **P2-022** | Manual real-device checklist: iOS Safari PWA install and add, Android share target | Manual | R-021, R-020 | Per release |

**Total P2:** ~22 rows

### P3 (Low)

**Criteria:** Rare, cosmetic, or experimental behavior with minimal impact and an easy workaround. Risk score is supporting evidence and is not a required condition.

| Test ID | Requirement | Test Level | Risk Link | Notes |
| ------- | ----------- | ---------- | --------- | ----- |
| **P3-001** | Theme renders in light and dark (spot-check screenshots) | Manual | — | UX-DR1 |
| **P3-002** | The global reduced-motion rule is present | Component | — | UX-DR2 |
| **P3-003** | Manifest and icons pass an installability check | Manual | R-021 | Story 1.14 |
| **P3-004** | Relative-time formatting rules | Unit | — | UX-DR18 |
| **P3-005** | Copy module matches the EXPERIENCE.md strings | Unit | — | UX-DR29 |
| **P3-006** | Burst of ~50 simulated Users: memory stays under the cap | Perf script | R-018 | Weekly |

**Total P3:** ~6 rows

---

## Execution Strategy

**Philosophy:** Run everything in PRs unless there's significant infrastructure overhead. Playwright with parallelization is extremely fast (100s of tests in ~10-15 min). SociaList's Playwright layer is deliberately thin, and most tests are Vitest, so the whole PR run should stay under ~10 min.

### Every PR (~8-12 min)

- Static: Oxlint (boundaries), typecheck, Relay and codegen drift, audience-table check
- Vitest DB-free (unit + component) and Vitest DB tier (API-DB, per-worker databases)
- Playwright: real-stack auth, sign-up, share and CSP flows, plus the browser smoke on 3 engines and a mobile viewport
- Image build

### Weekly (~30-60 min)

- Race-suite burn-in: P0-008, P0-012 and P1-015 repeated ~50× to catch nondeterminism (R-025)
- Resource baseline and burst (P1-029, P3-006) against the built image
- No k6: there is no throughput SLA (NFR-10 is a footprint constraint)

### Manual (per release)

- P2-022 real-device checklist, P3-001 theme spot-check, P3-003 installability

---

## QA Effort Estimate

Developer test effort only. Infrastructure blockers (TC-1 to TC-7) are architecture work and aren't counted.

| Priority | Count | Effort Range | Notes |
| -------- | ----- | ------------ | ----- |
| P0 | ~14 | ~1–1.75 weeks (~40–70 h) | Persona matrix, race orchestration, SSRF stubs |
| P1 | ~33 | ~1.5–2.25 weeks (~55–90 h) | Mostly API-DB with factories |
| P2 | ~22 | ~3–6 days (~25–45 h) | Components, ops checks |
| P3 | ~6 | ~1–2 days (~5–10 h) | Scripts and manual |
| **Total** | ~75 | **~3–5.5 weeks (~125–215 h)** | **One developer, spread across E1–E11** |

**Assumptions:**

- Includes test design, implementation, debugging and CI integration
- Excludes ongoing maintenance (~10%)
- Assumes the TC-1, TC-2, TC-4 and TC-5 infrastructure is ready. Building the factories and persona fixtures is in the P0 range.

---

## Implementation Planning Handoff

| Work Item | Owner | Target Milestone | Dependencies/Notes |
| --------- | ----- | ---------------- | ------------------ |
| `core/clock` plus time helpers (TC-1) | Builder | Story 1.3 | Before 1.8 |
| `test/seed` factories and personas (TC-2) | Builder | Stories 1.3, 1.10 | Test-only harness code; no AD-1 change |
| Race helper (TC-5) | Builder | Story 1.3 | Used by 1.7, 3.5, 4.6 |
| Rate-limit test config (TC-4) | Builder | Story 1.8 | Needs the limit numbers |
| Fetcher and floor injection (TC-3, TC-6) | Builder | Stories 8.1, 8.6 | Cut-2 |
| Vitest coverage (v8) on the server | Builder | Story 1.1 | Enables the ≥80% gate |

---

## Tooling & Access

| Tool or Service | Purpose | Access Required | Status |
| --------------- | ------- | --------------- | ------ |
| `@seontechnologies/playwright-utils` | `apiRequest` and `interceptNetworkCall` fixtures for the Playwright tier | npm | Pending: not in the Stack table; add and pin it |
| `@axe-core/playwright` | P2-019 accessibility scan | npm | Pending |

AD-17's network-stubbed browser flows use Playwright `page.route`. With playwright-utils adopted, use its `interceptNetworkCall` fixture for those stubs instead, so there's one dialect.

---

## Interworking & Regression

| Service/Component | Impact | Regression Scope | Validation Steps |
| ----------------- | ------ | ---------------- | ---------------- |
| **`policy/` and `data/`** | Every epic adds scopes | The full DB tier, especially P0-001, P0-002 and P0-005 | Green on every PR |
| **Better-Auth (pinned 1.7)** | Upgrades can add routes or change hooks | P0-007, P0-008, P1-002, P1-003 | Run on any auth dependency bump |
| **guarded-fetch (pinned 0.3.0)** | Upgrades can change address checks | P0-010 | Run on any bump |
| **Relay / TanStack** | Store and loader behaviour | P1-021, P1-033, P0-013 | Component suite plus Playwright |

**Regression strategy:** the seven standing suites (AD-17) are the regression floor and must never be skipped. Any `test.skip` needs a reason and a linked issue (test-quality.md).

---

## Appendix A: Code Examples & Tagging

```typescript
import { test as base, mergeTests } from '@playwright/test';
import { test as apiRequestFixture } from '@seontechnologies/playwright-utils/api-request/fixtures';
import { test as interceptFixture } from '@seontechnologies/playwright-utils/intercept-network-call/fixtures';
import { expect } from '@playwright/test';

const test = mergeTests(base, apiRequestFixture, interceptFixture);

test('@P0 @E2E @Security sign-out leaves no previous user data', async ({ page }) => {
  await page.goto('/sign-in');
  await page.getByLabel('Username').fill(process.env.OWNER_USERNAME!);
  await page.getByLabel('Password').fill(process.env.OWNER_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: process.env.OWNER_LIST_NAME! })).toBeVisible();

  await page.getByRole('button', { name: /account menu/ }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/sign-in/);

  await page.goBack();
  await expect(page.getByText(process.env.OWNER_LIST_NAME!)).toHaveCount(0);
});

test('@P1 @E2E-stub Add Item shows load-error state on server failure', async ({ page, interceptNetworkCall }) => {
  const graphql = interceptNetworkCall({
    method: 'POST',
    url: '**/graphql',
    fulfillResponse: { status: 500, body: { errors: [{ message: 'x', extensions: { code: 'INTERNAL' } }] } },
  });
  await page.goto('/lists');
  await graphql;
  await expect(page.getByText('Something went sideways')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});
```

**Run specific tags:**

```bash
npx playwright test --grep @P0
npx playwright test --grep "@P0|@P1"
npx playwright test --grep @Security
pnpm vitest run --project db -t "@P0"
```

Vitest test names carry the same `@P0`–`@P3` tags as Playwright, so `-t` filters work the same way across tiers.

---

## Appendix B: Knowledge Base References

- **Risk Governance:** `risk-governance.md` (scoring and gates)
- **Test Priorities Matrix:** `test-priorities-matrix.md` (P0–P3 criteria)
- **Test Levels Framework:** `test-levels-framework.md` (level selection, duplicate-coverage guard)
- **Test Quality:** `test-quality.md` (no hard waits, ≤1000 lines per test file, <1.5 min per test, no committed skips without a reason)
- **NFR Criteria:** `nfr-criteria.md`
- **ADR Quality Readiness Checklist:** `adr-quality-readiness-checklist.md`

---

**Generated by:** BMad TEA Agent
**Workflow:** `bmad-testarch-test-design`
**Version:** 4.0 (BMad v6)
