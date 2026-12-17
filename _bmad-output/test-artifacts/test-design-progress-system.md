---
runScope: 'system-level'
runKey: 'system'
workflowStatus: 'completed'
totalSteps: 5
stepsCompleted: ['step-01-detect-mode', 'step-02-load-context', 'step-03-risk-and-testability', 'step-04-coverage-plan', 'step-05-generate-output']
lastStep: 'step-05-generate-output'
nextStep: ''
lastSaved: '2026-11-22'
---

# Test Design Progress — System Level

## Step 1: Mode Detection
- Mode: System-Level (PRD + architecture spine + epics present; no sprint-status.yaml; workflow prefers system-level when both exist)
- run_scope: system-level, run_key: system
- No prior checkpoint existed — fresh run.

## Step 2: Context Loaded
- Config: tea_use_playwright_utils=true, tea_use_pactjs_utils=true (not installed; contract testing not relevant — no Pact artifacts, single SDL in packages/shared with Relay/codegen drift checks), tea_pact_mcp=mcp (not relevant), tea_browser_automation=auto (no running app — greenfield, browser exploration skipped), test_stack_type=auto
- Detected stack: fullstack (greenfield; inferred from ARCHITECTURE-SPINE Stack table — React 19 + Relay SPA, Hono + Yoga + Better-Auth + Prisma/MariaDB server)
- Artifacts: prds/prd-socialist-2026-10-18/prd.md; architecture/architecture-socialist-2026-11-22/ARCHITECTURE-SPINE.md (AD-1..AD-17, OI-1..OI-6); planning-artifacts/epics.md (E1–E11); specs/spec-socialist/*; ux EXPERIENCE.md (referenced via epics UX-DR list)
- Knowledge fragments: adr-quality-readiness-checklist, nfr-criteria, test-levels-framework, risk-governance, test-quality, test-priorities-matrix (referenced by step 4), playwright-cli
- No existing tests or code in repo.

## Step 3: Risk & Testability
- 28 risks registered (5 high ≥6: R-001, R-002, R-004, R-005, R-007). Full register in test-design-architecture.md.
- Key testability gaps: no clock abstraction (TC-1), E2E seeding limited to Users and AD-1 cli cannot import data/ (TC-2), safeFetch blocks loopback so preview pipeline cannot hit a local fixture server (TC-3), DB-backed rate limits trip under parallel tests (TC-4), race tests need deterministic interleaving helpers (TC-5), resolveLinkPreview 1s floor slows suites (TC-6).
- UNKNOWN thresholds: latency targets, sign-in rate-limit numbers, safeFetch body cap, NFR-10 RSS budget, per-IP limits for verifyPassword/inviteIsValid/resolveLinkPreview.

## Step 4: Coverage Plan
- 75 scenario rows: P0 14, P1 33, P2 22, P3 6. Every risk R-001..R-028 has at least one row.
- Execution: everything per PR (~8–12 min); weekly race burn-in + resource burst; manual device checklist per release.
- Effort: ~125–215 h (~3–5.5 weeks, one developer).
- Gates: P0 100%, P1 ≥95%, standing suites green, server policy/data/services line coverage ≥80%, high-risk mitigations verified by end of E5.

## Step 5: Outputs
- Execution mode: sequential (two documents written in one pass, then reconciled).
- test-design-architecture.md, test-design-qa.md, test-design/socialist-handoff.md
- Checklist validation: passed, with two noted deviations — P0 share ~19% (above <10% guidance; justified by the PRD's security-first priority) and the architecture doc runs ~265 lines (above the ~150–200 target, mostly the 28-row risk tables).
- No browser sessions opened (greenfield, nothing to explore). No temp artifacts outside test_artifacts.
