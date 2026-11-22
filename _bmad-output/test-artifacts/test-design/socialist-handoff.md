---
title: 'TEA Test Design → BMAD Handoff Document'
version: '1.0'
workflowType: 'testarch-test-design-handoff'
inputDocuments:
  - _bmad-output/test-artifacts/test-design-architecture.md
  - _bmad-output/test-artifacts/test-design-qa.md
  - _bmad-output/planning-artifacts/epics.md
sourceWorkflow: 'testarch-test-design'
generatedBy: 'TEA Master Test Architect'
generatedAt: '2026-11-22'
projectName: 'socialist'
---

# TEA → BMAD Integration Handoff

## Purpose

This bridges the system-level test design and the epics. **Status 2026-11-22:** the story additions below have been applied to `epics.md`, except the Release row, which has no story. `epics.md` already exists and already carries most AD-17 test ACs, so this handoff lists **additions and amendments** to existing stories rather than raw input for `create-epics-and-stories`. Apply them with `bmad-correct-course` or by editing the stories directly.

## TEA Artifacts Inventory

| Artifact | Path | BMAD Integration Point |
| -------- | ---- | ---------------------- |
| Test Design: Architecture | `_bmad-output/test-artifacts/test-design-architecture.md` | Blockers TC-1 to TC-7, risk register, mitigation plans |
| Test Design: QA | `_bmad-output/test-artifacts/test-design-qa.md` | Coverage rows P0–P3, execution, estimates |
| Risk Assessment | (in the architecture doc) | Epic quality gates, story priority |
| Coverage Strategy | (in the QA doc) | Story test ACs |

## Epic-Level Integration Guidance

### Risk References

| Epic | P0/P1 risks that gate it |
| ---- | ------------------------ |
| E1 | R-001, R-002, R-004, R-005 (OI-1), R-007 (OI-3), R-011, R-012, R-013, R-016 (OI-2), R-018 (OI-5), R-019 (OI-4) |
| E2 | R-001 (Item scopes, `createItems`), R-014, R-015, R-017 (Owner order) |
| E3 | R-005, R-003 (bad Invite indistinguishable), R-004 (Invite admin-only) |
| E4 | R-001, R-006, R-009, R-016, R-017 (shared-open order) |
| E5 | R-012 (reset revokes), R-015 (User delete), R-024 |
| E6 | R-002 (Read leak through order and payload), R-026 |
| E7 | R-001, R-017 (shared-limited order) |
| E8 | R-007, R-010, R-018 (re-measure) |
| E9 | R-020 |
| E10 | R-002 (`ReactionGroup.users`) |
| E11 | R-009 (pointer fallback) |

### Quality Gates

- **Every epic:** all P0 rows for its stories pass, all seven AD-17 standing suites stay green, and P1 ≥95%.
- **E1 exit:** TC-1, TC-2, TC-4 and TC-5 are in place, OI-1 to OI-6 are settled, and the NFR threshold numbers (rate limits, body caps) are recorded.
- **E5 exit (end of Core):** the high-risk mitigations for R-001, R-002, R-004 and R-005 are verified, and server line coverage on `policy/`, `data/` and `services/` is ≥80%.
- **E8 exit:** R-007 verified with the injected fetcher (TC-3), and the NFR-10 baseline re-measured.

## Story-Level Integration Guidance

### P0/P1 Test Scenarios → Story Acceptance Criteria (additions only)

| Story | Add this AC | Source |
| ----- | ----------- | ------ |
| 1.1 | Vitest coverage (v8) reports for the server packages run in CI | QA Exit Criteria |
| 1.3 | `core/clock` exists, queries take `now` from it (no SQL `NOW()` in policy-relevant filters), and helpers age session and rate-limit rows | TC-1 |
| 1.3 | `test/seed` factories (`user`, `friendPair`, `list`, `item`, `invite`) and a persona fixture, in test-only code outside `apps/server/src`, excluded from the prod image | TC-2 |
| 1.3 | A two-connection race helper asserts that the second transaction blocks on the row lock | TC-5 |
| 1.4 | GraphQL error `extensions` carry only `code` (and the response-level `viewerId`), with no request ID or timing | TC-7 |
| 1.8 | Tests run with a test `TRUSTED_PROXIES` and a per-worker `X-Forwarded-For`; a reset helper clears the rate-limit table; the limit numbers are recorded | TC-4 |
| 1.10 | Playwright global setup seeds personas through `test/seed`, not only Users | TC-2 |
| 1.15 | The body caps (page, image) are stated as numbers and asserted | NFR-7 unknown |
| 8.1 | `ensurePreview` takes an injected fetcher; production wiring is fixed to `safeFetch`; no config relaxes address rules | TC-3 |
| 8.6 | The autofill floor is injectable, and one test asserts the real 1 s floor | TC-6 |
| Release | Manual real-device checklist (iOS Safari PWA, Android share target) recorded per release | R-021, P2-022 |

Already covered by existing ACs (no change): the per-type AD-17 template, the admin-escalation, sign-up, access, SSRF, proxy-spoof, sliding-session and lists-index standing suites, the CSP first-load check, the sign-out data check and the Contributor byte-identical order test (Story 6.1).

### Data-TestId Requirements

None. UX-DR28 requires accessible names on every control, so tests select by role and name (`getByRole`, `getByLabel`). Add a `data-testid` only where no accessible name exists, such as skeleton containers (`data-testid="skeleton"`) and card wrappers in stacks (`data-testid="item-card"`).

## Risk-to-Story Mapping

| Risk ID | Category | P×I | Recommended Story/Epic | Test Level |
| ------- | -------- | --- | ---------------------- | ---------- |
| R-001 | SEC | 2×3=6 | 1.6, then every story adding a type or field | API-DB, Unit |
| R-002 | SEC | 2×3=6 | 1.4, 6.1, 10.3 | API-DB, Component |
| R-004 | SEC | 2×3=6 | 1.5, 1.7, 3.2 | API-DB |
| R-005 | DATA | 2×3=6 | 1.7, 3.5, 3.6 | API-DB, E2E |
| R-007 | SEC | 2×3=6 | 1.15, 8.1 | Unit, API-DB |
| R-003 | SEC | 2×2=4 | 1.4, 3.3, 8.3 | API |
| R-006 | SEC | 2×2=4 | 4.6 | API-DB |
| R-010 | SEC | 2×2=4 | 8.3, 8.6 | API-DB |
| R-011 | SEC | 2×2=4 | 1.8 | API-DB |
| R-012 | SEC | 2×2=4 | 1.8, 5.2, 5.5 | API-DB |
| R-013 | SEC | 2×2=4 | 1.11, 1.12, 1.14 | E2E |
| R-014 | BUS | 2×2=4 | 2.6, 6.6 and every mutation story | Component |
| R-016 | DATA | 2×2=4 | 1.6, 4.3, 4.5 | API-DB |
| R-017 | SEC | 2×2=4 | 2.6, 4.7, 6.7, 7.1 | API-DB |
| R-018 | PERF | 2×2=4 | 1.16, E8 | Perf script |
| R-019 | TECH | 2×2=4 | 1.9 | Component |
| R-020 | BUS | 2×2=4 | 9.1, 9.2 | Unit, E2E |
| R-021 | BUS | 2×2=4 | 1.10, release checklist | E2E, Manual |
| R-025 | TECH | 2×2=4 | 1.3 | API-DB (weekly burn-in) |
| R-008 | SEC | 1×3=3 | 1.1, 1.2, 1.10, 2.7 | Unit, Component, E2E |
| R-009 | SEC | 1×3=3 | 4.10, 11.3 | API-DB |
| R-015 | DATA | 1×3=3 | 2.5, 5.6 | API-DB |
| R-023 | SEC | 1×3=3 | 1.2, 5.5 | API |
| R-024 | SEC | 1×3=3 | 5.1–5.3 | API-DB |
| R-022 | OPS | 1×2=2 | 1.2, 1.3 | API, API-DB |
| R-026 | BUS | 1×2=2 | 6.1–6.6 | API-DB |
| R-027 | SEC | 1×2=2 | 1.9, 1.11 | Unit, E2E |
| R-028 | PERF | 1×1=1 | 8.6 | API |

## Recommended BMAD → TEA Workflow Sequence

1. **TEA Test Design** (`TD`) → this handoff (done)
2. **Apply story amendments** (table above) with `bmad-correct-course` or a direct edit of `epics.md`
3. **TEA Framework** (`TF`) → scaffold Vitest projects and Playwright with playwright-utils (Story 1.1 / 1.10 alignment)
4. **TEA ATDD** (`AT`) → failing acceptance tests per story, P0 first
5. **BMAD Implementation** → test-first per AD-17
6. **TEA Automate** (`TA`) → fill P1/P2 coverage
7. **TEA Trace** (`TR`) → coverage and gate decision per epic

## Phase Transition Quality Gates

| From Phase | To Phase | Gate Criteria |
| ---------- | -------- | ------------- |
| Test Design | Epic/Story Creation | All P0 risks have a mitigation strategy (done); story amendments applied |
| Epic/Story Creation | ATDD | Stories carry the added ACs; NFR threshold numbers decided |
| ATDD | Implementation | Failing acceptance tests exist for every P0/P1 row in the story |
| Implementation | Test Automation | All acceptance tests and standing suites pass |
| Test Automation | Release | Trace shows ≥80% coverage of P0/P1 requirements; manual device checklist done |
