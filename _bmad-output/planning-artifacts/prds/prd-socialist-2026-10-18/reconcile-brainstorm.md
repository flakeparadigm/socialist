# Input reconciliation: tech-stack brainstorm (2026-10-17)

Inputs: `brainstorming/brainstorm-fullstack-tech-stack-2026-10-17/brainstorm-intent.md` and `api-authz-test-checklist.md`.
Compared against: `prd.md` and `addendum.md`. Only product-level items are listed; tech-stack choices are left to architecture.

## Resolved by the PRD (no action)

- Invite-only vs open sign-up (deferred in brainstorm): PRD decides invite-only (FR-1 to FR-3, section 6).
- Shape of list items (deferred; affects uploads and link previews): PRD decides title plus optional link, no uploads, no description (FR-20, section 6). Only stored binary is the preview image cache (FR-22, addendum).
- Link previews: covered by FR-22, NFR-7, with SSRF safety left as an open question.
- Email / magic links deferred: consistent (email stored, none sent, FR-5).
- Realtime = refresh on load: consistent (NFR-11).
- Authz checklist items 3 (field-level privacy) and 5 (no session): covered by NFR-8, FR-30, FR-4, NFR-1.

## Gaps and contradictions

1. **Contradiction: profile existence is revealed (FR-7 vs NFR-2).** NFR-2 and the checklist's ID-guessing rule say inaccessible and unknown profiles must give the same response. FR-7 shows a non-Friend's username and a Friend-request button, while an unknown username 404s. Anyone signed in can therefore confirm which usernames exist. The PRD should state whether this is accepted (the profile URL is meant to be shareable) and drop profiles from NFR-2's list, or change FR-7.
2. **ID-guessing rule only covers Lists, Invite links, profiles.** The checklist requires that requests for another user's IDs return nothing and do not reveal existence. NFR-2 does not name Items, reactions, Friend requests or Users. Item and reaction access is the main leak path in shared-limited Lists, where one Contributor must not see another's Items or reactions on them. Extend NFR-2 to Items, reactions and Friend requests.
3. **No product requirement for the first Admin account.** Sign-up is invite-only, and only the Admin creates invites, so the PRD never says how the first Admin exists. The brainstorm flagged "disable sign-up so the real app is never accidentally open" as unverified. Add a product constraint that no deployment path leaves sign-up open and that the first Admin comes from a controlled step (details for architecture).
4. **Passkeys dropped without a decision.** The brainstorm chose Better Auth with passkeys plus a password fallback. The PRD specifies password only (FR-3, FR-4) and never mentions passkeys. Record whether passkeys are v1, later, or out of scope, since they affect sign-in UX, NFR-5 (HTTPS needed), and account recovery.
5. **Rate limiting and security headers ownership is unstated.** The brainstorm assigns rate limiting, TLS and security headers to Traefik. The PRD leaves sign-in protection as open (FR-4, NFR-3) and says only "served over HTTPS" (NFR-5). Decide whether the product requirement is met by the proxy or must also hold in the app, so the requirement is testable.

## Minor notes

- The checklist expects authz tests for every schema change, including "mutations that write to another user's list" and "friend-only visibility". The PRD has no testability or acceptance-criteria statement for this; consider a cross-cutting NFR that each access rule has an API-level test with two or more Users.
- The brainstorm's LAN spike runs over plain HTTP, which conflicts with NFR-5 only if the spike is treated as a deployment. It is a throwaway, so no change is needed.
