# API Authorization Test Checklist

Captured during the tech-stack brainstorm (2026-10-17). Priority from User: friends' data must never leak, and agents will contribute heavily, so these checks must be explicit.

## Approach

- Authorization is tested at the **GraphQL API level** against the **real backend** (real database, throwaway test data), not through a browser.
- Tests sign in as two or more distinct users and send GraphQL requests directly.
- Write these tests when the schema is designed, before the resolvers exist. Add one for each new type, field or connection.
- Rationale: the frontend can't show data the backend doesn't return, so the API is where a leak would happen.

## What each schema change must be tested for

1. **Global lookups:** a `node(id:)` query (or any fetch-by-ID entry point) must apply the same permission checks as the normal path.
2. **Nested data:** connections and child fields must not return another user's items, even when the parent object is visible.
3. **Field-level access:** private fields (for example an email address) stay private even when the parent object is visible to the caller.
4. **ID guessing:** signed in as User A, requesting User B's IDs returns nothing, and the response doesn't reveal whether the ID exists.
5. **No session:** unauthenticated requests get nothing, for queries and for mutations.

## Notes

- These are starting points from the brainstorm, not a complete security review. Add cases as the schema grows (mutations that write to another user's list, friend-only visibility, and so on).
- The layers around this are: Relay mock-environment unit tests, network-stubbed browser tests for UI flows, and a few real-stack browser tests for sign-in and passkeys.
