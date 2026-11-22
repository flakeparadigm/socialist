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
  - _bmad-output/specs/spec-socialist/SPEC.md
  - _bmad-output/specs/spec-socialist/requirements.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/adr-quality-readiness-checklist.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/nfr-criteria.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/risk-governance.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/test-levels-framework.md
  - .claude/skills/bmad-testarch-test-design/resources/knowledge/test-quality.md
---

# Test Design for Architecture: SociaList v1

**Purpose:** Architectural concerns, testability gaps and NFR requirements for the builder to review. It is the contract between test design and engineering on what must exist before test development begins.

**Date:** 2026-11-22
**Author:** BMad TEA (Master Test Architect)
**Status:** Architecture Review Pending
**Project:** socialist
**PRD Reference:** `_bmad-output/planning-artifacts/prds/prd-socialist-2026-10-18/prd.md`
**ADR Reference:** `_bmad-output/planning-artifacts/architecture/architecture-socialist-2026-11-22/ARCHITECTURE-SPINE.md` (AD-1 to AD-17)

---

## Executive Summary

**Scope:** All of v1: React/Relay PWA, GraphQL API (Yoga on Hono), Better-Auth, invite sign-up, the viewer-scoped policy/data chokepoint, link previews and media, MariaDB, single-container deployment. Epics E1–E11.

**Business context (PRD):** A self-hosted hobby app for 10–20 friends. "Friends' data security is the builder's top priority" (PRD §5). Ease of adding an Item is the top product priority (SM-3). There is no revenue or launch date.

**Architecture:**

- **Single chokepoint:** every read ANDs an AD-2 visibility builder, every field has one AD-3 audience, and CI fails on drift.
- **Auth surface minimized:** three Better-Auth endpoints, a restricted admin role, the CLI-only Admin bootstrap (AD-11, AD-12, AD-13).
- **Test tiers are already decided (AD-17):** MariaDB only where the logic lives in SQL. Everything else is DB-free. There are seven standing suites.

**Expected scale:** 10–20 Users, comfortable up to ~50, on 1 vCPU / 1.5 GB (NFR-10).

**Risk summary:**

- **Total risks:** 28 (5 high ≥6, 19 medium, 4 low)
- **High-priority:** 5, all security or data integrity, all on the authorization and auth paths
- **Test effort:** ~75 scenario rows, ~3–5.5 weeks for one developer (detail in the QA doc)

The architecture is unusually test-ready: AD-17 already names the tiers and standing suites. This review adds **four blockers** that AD-17 assumes but doesn't provide: clock control, a seeding path for E2E, rate-limit isolation and deterministic race orchestration.

---

## Quick Guide

### 🚨 BLOCKERS - Team Must Decide (Can't Proceed Without)

1. **TC-1: Clock control.** The design has no injectable clock. Invite expiry (7 d), sliding sessions (`updateAge` 1 d, 30 d expiry), `items30d`, the 24 h sweep, `TRANSIENT` retry, the 1 h media grant and rate-limit windows can't be tested without one. Provide `core/clock`, pass `now` into queries instead of SQL `NOW()`, and add a harness helper that ages Better-Auth session and rate-limit rows. (recommended owner: Builder, Story 1.3, before 1.8)
2. **TC-2: E2E seeding path.** AD-1 lets `cli` import only `auth` and `data/system`, and Story 1.10 seeds only Users. Real-stack flows for Friends, shared Lists and Contributors need richer state. Extend Story 1.3's harness seed helpers (test-only code outside `apps/server/src`, so outside the AD-1 table) into persona factories, and have Playwright global setup reuse them. They're never reachable over HTTP and not in the production image. (Builder, Story 1.3 / 1.10; ACs added)
3. **TC-4: Rate-limit isolation.** DB-backed limits key on client IP. Parallel workers all sign in from `127.0.0.1` and will trip the `/sign-in/username` rule. Provide a test config whose `TRUSTED_PROXIES` admits the test runner, so each worker sends its own `X-Forwarded-For`, plus a reset helper for the rate-limit table. (Builder, Story 1.8)
4. **TC-5: Deterministic race orchestration.** The standing suites for concurrent Invite use, the access race and the friend-request retry are vacuous if both transactions don't actually overlap. The harness needs a two-connection helper that holds the row lock and asserts the second transaction blocks, not `Promise.all` plus hope. (Builder, Story 1.3)

**What we need:** these four in Epic 1, or the P0 standing suites can't be trusted.

### ⚠️ HIGH PRIORITY - Team Should Validate

1. **R-007 / TC-3: Preview pipeline testability.** `safeFetch` correctly blocks loopback, so integration tests can't point `ensurePreview` at a local fixture server. Recommendation: `ensurePreview` takes its fetcher as a parameter. Pipeline tests inject a stub, and `safeFetch` keeps its own DNS-stubbed SSRF suite. Never add an "allow loopback" config key. (Builder approves, Story 8.1)
2. **TC-6: `resolveLinkPreview` 1 s floor.** Make the floor injectable so DB-free tests don't each wait 1 s. One test asserts the real floor. (Story 8.6)
3. **R-005 / OI-1:** Settle the transactional adapter in Story 1.7 as planned. If the `claimedAt` fallback is taken, the sign-up standing suite gains a "claim released after 5 min" case, which needs TC-1.
4. **Unknown NFR thresholds:** Decide the sign-in rate-limit numbers, `safeFetch` body caps, and the per-IP limits for `verifyPassword`, `inviteIsValid` and `resolveLinkPreview`. Tests need numbers to assert. (Builder, before Stories 1.8 / 1.15)
5. **R-021:** Accept a short manual real-device checklist (iOS Safari PWA, Android share target) as FR-36 / FR-35 evidence. Playwright WebKit isn't iOS Safari.

### 📋 INFO ONLY - Solutions Provided

1. **Test strategy:** AD-17 tiers as written. Unit (DB-free Vitest), API on MariaDB (GraphQL through `app.request` against a per-worker DB), Component (Relay mock environment), and a thin Playwright layer (real-stack auth, share and CSP flows, plus network-stubbed UI flows).
2. **Tooling:** Vitest 5.1 + RTL, Playwright 1.65 with `@seontechnologies/playwright-utils` for the Playwright tier, and a MariaDB 12.3 Compose service.
3. **CI:** everything on every PR (AD-16 list). A weekly job adds race-suite burn-in and the resource baseline.
4. **Coverage:** ~75 scenario rows prioritized P0–P3 in `test-design-qa.md`.
5. **Quality gates:** P0 100%, P1 ≥95%, all seven standing suites green, and high-risk mitigations done before the end of the Core tier (E5).

---

## For Architects and Devs - Open Topics 👷

### Risk Assessment

**Total risks identified:** 28 (5 high-priority ≥6, 19 medium, 4 low)

#### High-Priority Risks (Score ≥6) - IMMEDIATE ATTENTION

| Risk ID   | Category | Description | Probability | Impact | Score | Mitigation | Owner | Timeline |
| --------- | -------- | ----------- | ----------- | ------ | ----- | ---------- | ----- | -------- |
| **R-001** | **SEC** | A read (lookup, count, aggregate, connection or write-time lookup) skips its AD-2 builder and exposes another User's List or Item (NFR-1; AD-2 "Every read ANDs a builder") | 2 | 3 | **6** | AD-1 lint boundaries; AD-17 per-type authz template written before each resolver; DB-tier authz suite | Builder | E1 (1.6), then every story adding a type or field |
| **R-002** | **SEC** | An Owner-only field (`isRead`, `unreadCount`, `ReactionGroup.users`, `visibility`, `access`, `archivedItems`) leaks through a payload re-read, a derived order or an optimistic write (FR-26, NFR-8, AD-3) | 2 | 3 | **6** | Audience-table CI check; audience tests; byte-identical Contributor payload and order whatever the Read state | Builder | E1 (1.4), E6 (6.1) |
| **R-004** | **SEC** | Admin creation or promotion through a Better-Auth plugin route, a path-normalization variant or sign-up body mass assignment (FR-39, AD-11, AD-12) | 2 | 3 | **6** | Endpoint allowlist with normalization rejects; restricted role; sign-up body-key allowlist; admin-escalation standing suite | Builder | E1 (1.5, 1.7) |
| **R-005** | **DATA** | Sign-up transaction not shared with Better-Auth's adapter (OI-1): a failed sign-up burns the Invite, a concurrent use creates two accounts, or onboarding is left half done (FR-3, AD-13) | 2 | 3 | **6** | Settle OI-1 in 1.7; claim-by-delete-exactly-1; idempotent `onboarding.ensure`; sign-up standing suite with forced interleaving (TC-5) | Builder | E1 (1.7), E3 (3.5) |
| **R-007** | **SEC** | SSRF through preview fetch: DNS rebinding, redirect to private, IPv6-mapped addresses, or guarded-fetch 0.3.0 body and deadline gaps (OI-3) (FR-22, NFR-7, AD-14) | 2 | 3 | **6** | `safeFetch` the only outbound path (lint); SSRF standing suite with DNS stubs; exact pin; fetcher injection for pipeline tests (TC-3) | Builder | E1 (1.15), E8 (8.1) |

#### Medium-Priority Risks (Score 3-5)

| Risk ID | Category | Description | Probability | Impact | Score | Mitigation | Owner |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ---------- | ----- |
| R-003 | SEC | `NOT_FOUND` isn't byte-identical across missing, forbidden, malformed and wrong-type IDs, or `/media` 404s differ (NFR-2, AD-9, AD-14) | 2 | 2 | 4 | Raw-body equality assertions; no request ID or timing in error bodies | Builder |
| R-006 | SEC | Access race leaves a private List with `ListAccess` rows that reactivate on a later switch to shared (FR-18, AD-6) | 2 | 2 | 4 | List row lock; insert re-checks visibility; access standing suite | Builder |
| R-008 | SEC | Stored XSS through titles, usernames, List names, preview metadata or link schemes (NFR-6, FR-21, AD-15) | 1 | 3 | 3 | React text only, `dangerouslySetInnerHTML` lint ban, shared scheme validator, strict CSP, Playwright CSP check | Builder |
| R-009 | SEC | Unfriend leaves residual access or a stale `homeListId` / `lastAddedListId` (FR-12, FR-38, AD-6) | 1 | 3 | 3 | Single-tx unfriend; read-time friendship backstop in `visibleLists` | Builder |
| R-010 | SEC | Preview image oracle: `/media` serves an image to a viewer who can't see the Item, or the 1 h grant reveals what others link (AD-14) | 2 | 2 | 4 | `authorizePreviewImage` via `itemById` or session grant; identical 404 | Builder |
| R-011 | SEC | Sign-in throttling bypassed by a spoofed `X-Forwarded-For` or a mis-set `TRUSTED_PROXIES` (FR-4, NFR-3, AD-11) | 2 | 2 | 4 | `core/clientIp` overwrite; proxy-spoof standing test | Builder |
| R-012 | SEC | Sliding refresh not forwarded, so Users get signed out (NFR-9), or a reset or password change doesn't revoke sessions (AD-11, AD-12) | 2 | 2 | 4 | Sliding-session standing test (needs TC-1); revoke assertions | Builder |
| R-013 | SEC | Previous User's data shown after sign-out or account switch, from the Relay store or the service worker (AD-10, Stories 1.12, 1.14) | 2 | 2 | 4 | New Environment on auth change; `viewerId` check; service-worker denylist; Playwright sign-out flow | Builder |
| R-014 | BUS | An optimistic updater diverges: wrong revert, wrong connection edit or archive-undo misplacement (AD-10) | 2 | 2 | 4 | One updater per mutation; `mutation-effects.md`; component tests on revert | Builder |
| R-015 | DATA | Wrong cascade on User or List delete, or an Admin is deletable (FR-13, FR-16, AD-7) | 1 | 3 | 3 | Schema-enforced FKs; DB cascade tests | Builder |
| R-016 | DATA | Friendship pair integrity: `CHECK` with cascading FKs unverified on MariaDB 12.3 (OI-2), or mirrored rows and request races (AD-6) | 2 | 2 | 4 | Settle OI-2 in 1.6; constraint test; retry-once test | Builder |
| R-017 | SEC | The lists-index order is wrong for a role and reveals others' activity (shared-limited) or archived Items to Contributors (FR-17, AD-5) | 2 | 2 | 4 | Policy-scoped `groupBy`; three per-role standing tests | Builder |
| R-018 | PERF | Prisma 7 + sharp exceed the 1 vCPU / 1.5 GB budget (OI-5, NFR-10) | 2 | 2 | 4 | Story 1.16 baseline, re-measured in E8; heap cap; sharp concurrency 1 | Builder |
| R-019 | TECH | The pinned new-major toolchain (Relay 21, vite-plugin-relay, Vitest 5, TanStack `loadQuery`) fails to wire, blocking component tests (OI-4) | 2 | 2 | 4 | Settle in Story 1.9 before any feature UI | Builder |
| R-020 | BUS | Share payloads differ across Android apps, e.g. the URL inside `text` with `url` empty (FR-35) | 2 | 2 | 4 | `parseShare` table-driven unit tests from captured payloads | Builder |
| R-021 | BUS | iOS Safari behaviour (PWA, `BroadcastChannel`, link-open `visibilitychange` deferral) not reproduced by Playwright WebKit (FR-36) | 2 | 2 | 4 | WebKit project in CI plus a manual real-device checklist | Builder |
| R-023 | SEC | Passwords, cookies or reset passwords in logs (NFR-4, AD-16) | 1 | 3 | 3 | Pino redaction; log-capture test | Builder |
| R-024 | SEC | Username or password change without the current password, or email shown to non-self (FR-5, AD-3, AD-11) | 1 | 3 | 3 | `verifyPassword` first; email only on `Viewer` and Admin rows | Builder |
| R-025 | TECH | The race standing suites are flaky or vacuous without forced interleaving (AD-17) | 2 | 2 | 4 | TC-5 helper; weekly burn-in | Builder |

#### Low-Priority Risks (Score 1-2)

| Risk ID | Category | Description | Probability | Impact | Score | Action |
| ------- | -------- | ----------- | ----------- | ------ | ----- | ------ |
| R-022 | OPS | Deploy misconfiguration: invalid env, migrations not run, non-binary collation (AD-16) | 1 | 2 | 2 | Startup validation tests; collation test |
| R-026 | BUS | Item state transitions wrong, e.g. Done not setting Read or an edit resetting state (AD-4) | 1 | 2 | 2 | Unit and API state tests |
| R-027 | SEC | Open redirect through `?redirect=` (AD-10 `safeRedirect`) | 1 | 2 | 2 | `safeRedirect` unit table |
| R-028 | PERF | The 1 s floor and the 2-fetch cap make autofill feel slow (AD-14, SM-3) | 1 | 1 | 1 | Document; watch in use |

#### Risk Category Legend

- **TECH**: architecture or integration flaws · **SEC**: access control, auth, data exposure · **PERF**: resource limits, latency · **DATA**: loss, corruption, inconsistency · **BUS**: UX harm, logic errors · **OPS**: deployment, config, monitoring

---

### NFR Testability Requirements

| NFR Category | Threshold / Requirement | Current Design Support | Gap / Decision Needed | Planned Evidence |
| ------------ | ----------------------- | ---------------------- | --------------------- | ---------------- |
| Security: authz (NFR-1, NFR-2, NFR-8) | Every read and write viewer-scoped; byte-identical not-found | Supported (AD-2, AD-3, AD-9, AD-17) | None | DB-tier authz suite, audience CI check |
| Security: auth (NFR-3, NFR-4, NFR-9, FR-39) | 30 d sliding session, 1 d `updateAge`; slow hash; throttled sign-in | Partial | Rate-limit attempts and window **UNKNOWN**; clock control (TC-1) | Standing suites: escalation, sign-up, sliding session, proxy spoof |
| Security: content and transport (NFR-5, NFR-6) | Exact AD-15 CSP; inert text | Supported | None | Header test, Playwright CSP check, lint |
| Security: SSRF (NFR-7) | Private, rebinding and redirect blocked; ~8 s deadline; capped body | Partial | Body cap size **UNKNOWN**; OI-3 | SSRF standing suite |
| Performance / capacity (NFR-10) | 1 vCPU / 1.5 GB, 10–20 Users (~50 max) | Partial | RSS budget beside the other apps **UNKNOWN**; latency targets **UNKNOWN** (none set) | Story 1.16 ops notes, burst script |
| Reliability | `/healthz` with DB ping; SIGTERM drain; downtime accepted on upgrade | Supported for scope | No availability target (accepted, hobby) | Integration tests, logs |
| Maintainability | Oxlint boundaries, typecheck, codegen and Relay drift, audience check | Supported (AD-16) | Coverage target not stated | CI reports |

**Unknown thresholds:** sign-in rate-limit numbers; per-IP limits for `verifyPassword`, `inviteIsValid` and `resolveLinkPreview`; `safeFetch` page and image body caps; the NFR-10 RSS budget; any latency target. Each needs a number from the builder, not a guess.

**Assessment boundary:** final PASS/CONCERNS/FAIL belongs to `nfr-assess` once implementation evidence exists.

---

### Testability Concerns and Architectural Gaps

**🚨 ACTIONABLE CONCERNS**

#### 1. Blockers to Fast Feedback

| Concern | Impact | What Architecture Must Provide | Owner | Timeline |
| ------- | ------ | ------------------------------ | ----- | -------- |
| **TC-1 No clock** | Expiry, sliding-session, sweep, stats and grant tests are impossible or slow | `core/clock`; `now` passed to SQL; helpers that age session and rate-limit rows | Builder | Story 1.3 |
| **TC-2 E2E seeding** | Contributor and Friend flows can't be set up in Playwright | Harness seed factories and personas, reused by Playwright global setup; test-only, not in the prod image | Builder | Stories 1.3, 1.10 |
| **TC-4 Rate limits under parallel tests** | Random 429s, so flaky sign-in tests | Test `TRUSTED_PROXIES` plus a per-worker `X-Forwarded-For`; reset helper | Builder | Story 1.8 |
| **TC-5 Race orchestration** | Race suites pass without ever racing | Two-connection helper that holds the lock and asserts the second blocks | Builder | Story 1.3 |

#### 2. Architectural Improvements Needed

1. **TC-3 Fetcher injection for previews.** *Problem:* `safeFetch` blocks every local fixture server. *Change:* `ensurePreview(url, { fetcher })`, with production wiring fixed to `safeFetch`. *If not fixed:* the preview pipeline is tested only through mocks of its own internals, or someone adds a loopback bypass. *Timeline:* Story 8.1.
2. **TC-6 Injectable autofill floor.** *Problem:* the 1 s minimum response time slows every autofill test. *Change:* the floor is a parameter of the service, with a default of 1000 ms. *Timeline:* Story 8.6.
3. **TC-7 Error bodies carry no per-request data.** *Problem:* byte-identical `NOT_FOUND` breaks if a request ID or timestamp lands in `extensions`. *Change:* state in AD-9 that error `extensions` hold only `code` and `viewerId`. *Timeline:* Story 1.4.

---

### Testability Assessment Summary

#### What Works Well

- AD-17 already fixes the test tiers, the per-type authz template and seven standing suites. Most projects never get this far.
- One chokepoint (AD-2) and one audience table (AD-3) mean authz can be proven at the data layer and the API without UI tests.
- All business logic is headless through GraphQL (`app.request` needs no running server), with a shared SDL and drift checks, so there is no contract-test gap.
- IDs are random and generated in one place, `data/` builds views, and each worker gets its own database, which keeps tests parallel-safe.

#### Accepted Trade-offs (No Action Required)

- **No metrics, tracing or availability SLO.** `/healthz` plus Pino logs fit a 20-User hobby deployment (AD-16).
- **No zero-downtime deploys or rollback automation.** Downtime on upgrade and restore-from-backup are accepted (AD-16).
- **No load testing beyond a burst baseline.** NFR-10 is a footprint constraint, not a throughput SLA.

---

### Risk Mitigation Plans (High-Priority Risks ≥6)

#### R-001: Viewer-scoping bypass (Score: 6) - CRITICAL

1. Ship `policy/` builders and `data/` view mappers before any resolver (Story 1.6). AD-1 lint stops Prisma imports outside `data/**`.
2. Every story that adds a type or field writes the AD-17 authz template first (stranger `node(id)`, nested, ID guessing, no session, Contributor payload).
3. Write-time lookups use the named scopes only, and predicates run after `FOR UPDATE`.

**Owner:** Builder · **Timeline:** E1, then ongoing · **Status:** Planned · **Verification:** the DB-tier authz suite is green; lint fixtures prove the boundary rules fire.

#### R-002: Owner-only field leak (Score: 6) - CRITICAL

1. `policy/fields.ts` lists every field, and CI fails on SDL drift (Story 1.4).
2. Owner is decided only by `viewer.id === list.ownerId` in the same query. Authorship never grants an Owner field.
3. A Contributor's payload and order are byte-identical whatever the Read state (Story 6.1). Optimistic writes touch `OWNER` fields only when `viewerIsOwner`.

**Owner:** Builder · **Timeline:** E1, E6 · **Status:** Planned · **Verification:** audience tests plus the Read-state differential test.

#### R-004: Admin escalation (Score: 6) - CRITICAL

1. A Hono allowlist forwards exactly three endpoints and rejects `%`, `//`, `..`, a trailing `/` and uppercase. The request is rebuilt from `PUBLIC_BASE_URL`.
2. The custom admin role has no `create`, `set-role`, `update`, `impersonate` or `ban`, and `adminUserIds` is never set.
3. The `hooks.before` sign-up body allowlist; `create.before` throws for any caller but sign-up or the CLI marker.

**Owner:** Builder · **Timeline:** Stories 1.5, 1.7 · **Status:** Planned · **Verification:** the admin-escalation standing suite, including normalization variants.

#### R-005: Sign-up transaction integrity (Score: 6) - CRITICAL

1. Settle OI-1 with the forced-`linkAccount`-failure test on `create-admin` (Story 1.7).
2. Claim the Invite by deleting exactly 1 row inside the adapter transaction. If that's impossible, take the `claimedAt` fallback with a 5-minute release.
3. `onboarding.ensure` is idempotent and re-runs on session resolve.

**Owner:** Builder · **Timeline:** Stories 1.7, 3.5 · **Status:** Planned · **Verification:** the sign-up standing suite with TC-5 forced interleaving.

#### R-007: SSRF (Score: 6) - CRITICAL

1. `safeFetch` is the only outbound path, lint-enforced, with guarded-fetch pinned to exactly 0.3.0.
2. Check addresses at connect time, re-check every redirect hop (max 5), and apply the deadline and streamed body caps (settles OI-3).
3. The preview pipeline takes an injected fetcher (TC-3). No configuration ever relaxes the address rules.

**Owner:** Builder · **Timeline:** Stories 1.15, 8.1 · **Status:** Planned · **Verification:** the SSRF standing suite (private, IPv6-mapped, IP literals, rebinding, redirect-to-private, size, time).

---

### Assumptions and Dependencies

#### Assumptions

1. One person builds and tests. "Owner" means the builder throughout.
2. GraphQL is exercised in-process through Hono `app.request` for the API tier. Playwright runs against the built image or the server plus a built SPA.
3. MariaDB 12.3 in Compose is close enough to production for locking and collation behaviour.
4. guarded-fetch accepts an injectable DNS lookup (confirm at OI-3). If it doesn't, the SSRF suite needs a DNS server stub.

#### Dependencies

1. TC-1, TC-2, TC-4 and TC-5 are needed before Story 1.8's standing tests.
2. The NFR threshold numbers are needed before Stories 1.8 and 1.15.
3. OI-1 to OI-6 settle in their E1 stories as the epics plan.

#### Risks to Plan

- **Risk:** the scope tiers cut E6–E11 late. **Impact:** P1/P2 rows for those epics go unused. **Contingency:** coverage rows are tagged by epic, so cut rows are dropped without touching Core rows.
- **Risk:** guarded-fetch 0.3.0 can't meet the size and time caps. **Impact:** R-007 stays open. **Contingency:** a wrapper around it (allowed by Story 1.15), or keep previews cut (Cut-2).

---

**End of Architecture Document.** Test scenarios, tooling and execution live in `test-design-qa.md`.
