---
status: final
stepsCompleted: [1, 2, 3, 4]
inputDocuments:
  - _bmad-output/specs/spec-socialist/SPEC.md
  - _bmad-output/specs/spec-socialist/requirements.md
  - _bmad-output/specs/spec-socialist/glossary.md
  - _bmad-output/specs/spec-socialist/scope-tiers.md
  - _bmad-output/planning-artifacts/architecture/architecture-socialist-2026-11-22/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/ux-designs/ux-socialist-2026-11-21/EXPERIENCE.md
  - _bmad-output/planning-artifacts/ux-designs/ux-socialist-2026-11-21/DESIGN.md
  - _bmad-output/planning-artifacts/ux-designs/ux-socialist-2026-11-21/build-notes.md
---

# SociaList - Epic Breakdown

## Overview

This document breaks SociaList v1 into epics and stories. It draws on the canonical SPEC and its companions: requirements, glossary, scope tiers, the architecture spine (AD-1 to AD-17) and the UX contract (EXPERIENCE.md, DESIGN.md, build-notes.md). Requirement IDs (FR-n, NFR-n, CAP-n, AD-n, UJ-n) are the stable IDs from those documents. Glossary terms are used verbatim. In tables, E1 to E11 mean epics. In stories, toast and empty-state copy is cited by its EXPERIENCE.md code (S1–S22, E1–E9, M1–M9), often with its text. So "E6 shows" means error toast E6, not Epic 6.

## Requirements Inventory

### Functional Requirements

Grouped by capability. The tier from `scope-tiers.md` is in brackets: **[Core]** never cut, **[Cut-3]** cut in the worst case, **[Cut-2]** cut later, **[Cut-1]** cut first.

**CAP-1 Admin bootstrap and Invite links [Core]**
- FR-39: The first Admin is created by a one-time server command, separate from the web app code. No page or request can create or promote an Admin, not even an Admin's. Sign-up is impossible until the command has run.
- FR-1: The Admin creates an Invite link with an optional short description. It allows one sign-up and expires 7 days after creation. Only the Admin can create, view or delete Invites.
- FR-2: The Admin sees all Invites with description and status and can delete any of them. A used Invite is deleted automatically. A deleted Invite behaves exactly like one that never existed.

**CAP-2 Invite sign-up [Core]**
- FR-3: A valid Invite lets a person choose a username, an email and a password. Success creates the User and a private List, makes the User Friends with the inviting Admin, consumes the Invite and redirects to that List. Expired, used, deleted and unknown Invites return the same 404, and the sign-up page shows no inviter data. Usernames are 1 to 32 characters from `[A-Za-z0-9_-]` and unique ignoring case. Email is required. Passwords need at least 10 characters. A failed sign-up does not consume the Invite, and when two people use one Invite at once exactly one succeeds.

**CAP-3 Sign-in and sessions [Core]**
- FR-4: Sign in with username and password, and sign out. Every page and action except sign-in and sign-up requires a session.

**CAP-4 Account self-management [Core]**
- FR-5: A User changes their username, password and email. Username and password changes require the current password, and an email change does not. Email is visible only to the User and the Admin. The app sends no email. After a username change, the old profile URL returns 404.

**CAP-5 Admin user oversight [Core]**
- FR-6: The Admin sees every User with live stats: total Items created, Items created in the last 30 days, and Lists owned. The Admin can reset any User's password to a random value, shown once, which revokes that User's sessions.
- FR-13: The Admin can delete a User, and Users cannot delete themselves. The deleted User's Friendships and Friend requests are removed. Their Items on other Users' Lists stay, authored by "deleted user". Lists they owned are deleted with their Items. An Admin account can't be deleted through the app.

**CAP-6 Profiles and Friends [Core]**
- FR-7: Any signed-in User opens a profile at a URL keyed by username. A non-Friend sees the username and a send-request button. A Friend sees the username, a remove-Friend control and that User's Lists the viewer can access.
- FR-8: A User sends a Friend request from a non-Friend's profile. A second request is blocked while one is pending, and the button becomes Cancel. Sending to someone who has already sent you a request accepts theirs.
- FR-9: The Friends page lists incoming requests first, then sent requests, then Friends. The Friends nav link shows a badge while incoming requests exist.
- FR-10: The sender cancels a pending request from the recipient's profile or the sent list, and it disappears for the recipient.
- FR-11: The recipient accepts or declines each incoming request. Accepting makes the two Users Friends. A decline sends no notice.
- FR-12: Either Friend removes the other. Each immediately loses access to the other's Lists, which leave their lists index, and each is removed from every access list the other owns. Items already added stay. Backstop: a List is never shown to a User who isn't its Owner or a Friend of its Owner, even if a stale access entry exists.

**CAP-7 Lists lifecycle and lists index [Core]**
- FR-14: A User creates a List by naming it. New Lists are private. A User may have zero Lists.
- FR-15: The Owner renames a List.
- FR-16: The Owner deletes a List after confirming, which removes every Item, whatever its state, for everyone.
- FR-17: The lists index shows every List the User owns or can access. Every row shows name and Owner, owned rows also show Visibility and unread count, and the name opens the List. Rows are ordered by the newest Item the viewer can see, then by List creation.

**CAP-8 Visibility and access list [Core: private + shared-open; Cut-2: shared-limited]**
- FR-18: The Owner picks private, shared-limited or shared-open and adds or removes Friends on the access list. Only the Owner's Friends can be added. Switching to private clears the access list, and a later switch back starts empty. Switching between shared levels keeps it. A save applies to everyone at once. A private List never has access entries, even under concurrent writes.
- FR-19: A User opens a List they own or can access. The Owner sees all unarchived Items, shared-limited viewers see only their own Items, and shared-open viewers see all unarchived Items. A List without access gets the same response as one that doesn't exist.

**CAP-9 Add Item [Core]**
- FR-20: The Add Item form is available throughout the app, with a List choice (every List owned or accessible), a required title and an optional link. Choosing several Lists creates independent copies. Every Item records and shows its author and time added. An Item without a link is text-only, and there is no description field. Saving shows a loading state, then a success message. Afterwards: one List → that List; several Lists from an app page → stay; several from the share route → lists index.
- FR-21: Allowed link schemes are `http:`, `https:`, `mailto:` and `tel:`. Any other scheme is rejected with a clear message. The allowlist is short and extendable. Links render as followable links.
- FR-31: A visible Add Item control on every signed-in screen opens the form in one tap. On a phone the form has no sideways scrolling and works with one thumb.
- FR-32: The form pre-selects the List being viewed if the User can add to it, else the last List added to that is still accessible (after a multi-List add, the first one selected), else nothing. The User can change it, including choosing several. With no Lists, the form shows "no lists available".
- FR-33: After a successful save, every view on screen that should show the new Item updates without a reload. Other Users' changes appear on the next load.

**CAP-10 Link previews and title autofill [Cut-2]**
- FR-22: For `http(s)` links only, the server fetches the page's title and image and shows them with the Item. On failure or no metadata, the Item shows as a plain link with no error. Each preview is fetched once and stored, image included, and served from the app's own storage. The browser never contacts the linked site, and viewing a List never re-fetches.
- FR-23: When a User enters an `http(s)` link with an empty title, the title fills in from the page and stays editable. The field shows a loading indicator during the lookup. If no title is found, it stays empty and the User must type one.

**CAP-11 Edit and delete Items [Core]**
- FR-24: Only the author edits an Item's title and link, never while it is archived, even when the author is the Owner. Nobody else can edit, the Owner included. Changing the link refreshes the preview.
- FR-25: The author or the List's Owner deletes an Item. While it is archived, only the Owner can.

**CAP-12 Owner Item states [Cut-3]**
- FR-26: The Owner sees an Unread indicator on Unread Items. Contributor-added Items start Unread, and Owner-added Items start Read. The Owner marks Read by selecting the indicator, following the link, marking Done or using the Item menu. Contributors never see Read. The server returns Read as null to non-Owners, so order, names, counts and rows can't reveal it. Editing never changes Read, Done or Archived.
- FR-27: The Owner toggles Done with a check control. Marking an Unread Item Done also marks it Read, and un-marking leaves Read alone. Contributors see the control read-only, and the server rejects their changes.
- FR-28: The Owner's Item menu offers Mark read (if Unread), Mark unread (if Read), Archive (if not archived) and Unarchive (if archived).
- FR-29: The Owner's default view hides Archived Items, and an archived-items link opens them all. Archiving changes neither Read nor Done. Unread Archived Items still count toward the index's unread count. Only the Owner sees Archived Items or opens the archive view, and anyone else gets not-found. While archived, only the Owner can act on an Item, nobody can edit it, and a non-Owner author can neither see nor delete it.

**CAP-13 Reactions [Cut-1]**
- FR-30: Anyone who can see an Item adds reactions from a fixed emoji set and removes their own. Each User can use each emoji once per Item and several different emojis. Every viewer sees per-emoji counts, and only the Owner sees who reacted.

**CAP-14 PWA, share target, browsers [Core: FR-34, FR-36; Cut-2: FR-35]**
- FR-34: The app is an installable PWA with no in-app install prompt.
- FR-35: On Chrome for Android, the PWA is a share target accepting `title`, `text` and `url`. A share opens the Add Item form with title and link filled in and the List pre-selected per FR-32. A signed-out User signs in first and then lands on the filled form. The link is the first `http(s)` URL in `url`, else in `text`. Leftover text becomes the Title when the shared title is empty. With no URL, the link stays empty and the text becomes the Title.
- FR-36: Every feature works on the current and previous major versions of Safari (iOS, macOS), Chrome (Android, desktop) and Firefox (Android, desktop), except share-target submission. There is no offline use beyond installing.

**CAP-15 Home page [Cut-1]**
- FR-37: On the account page a User chooses as home page the lists index (default) or one accessible List. Sign-in lands on the home page, and sign-up still lands on the first List.
- FR-38: If the chosen List is deleted or access is lost, the home page becomes the lists index.

### NonFunctional Requirements

- NFR-1: Every read and write of a List, Item, reaction or profile is authorized on the server, never only hidden in the UI.
- NFR-2: Unknown and inaccessible Lists, Items, reactions, Friend requests and Invites give a byte-identical response. Accepted exceptions: username existence for signed-in Users (FR-7); username or email taken at sign-up for holders of a valid Invite (FR-3); email in use on email change (FR-5).
- NFR-3: Repeated failed sign-ins are slowed or blocked by the app, not the proxy, using the real client address behind configured trusted proxies.
- NFR-4: Passwords are stored only as salted slow hashes and never logged. The only plaintext exception is an Admin-reset password, shown once.
- NFR-5: HTTPS only, with standard security headers (strict CSP per AD-15).
- NFR-6: Titles, usernames, List names and preview data are untrusted text and never execute in a browser.
- NFR-7: Server-side fetches cannot reach the server or private networks by address (`localhost`, private ranges, cloud metadata, IPv6-mapped), by DNS resolution or rebinding, or through redirects. Fetches are capped in time and size.
- NFR-8: Private by default. New Lists are private. Email is visible only to the User and the Admin. Read and Archived are Owner-only, and Done is visible to viewers but changed only by the Owner. No third-party analytics or trackers.
- NFR-9: A session expires after 30 days of inactivity, and any request extends it. A regular User is never asked for a password just to add an Item.
- NFR-10: One container on 1 vCPU and 1.5 GB, for 10 to 20 Users and comfortable up to about 50.
- NFR-11: Other Users' changes appear on page load. There is no live push.

### Additional Requirements

From `ARCHITECTURE-SPINE.md`. There is no starter template. The repository is a greenfield pnpm monorepo built from the Structural Seed: `apps/web`, `apps/server`, `packages/shared`, `docker/`, on the pinned Stack table (Node 26, TS 7, React 19.3, Vite 8, Relay 21, TanStack Router 1.171, Mantine 9.9, Hono 5.0, Yoga 6.2, Better-Auth 1.7, Prisma 7.10.1 exact, MariaDB 12.3, guarded-fetch 0.3.0 exact, metascraper 6.0, sharp 0.35, Pino 10.4, Vitest 5.1, Playwright 1.66, Oxlint/Oxfmt).

- **AD-1 Module boundaries.** The server module import table is enforced by the Oxlint boundary config, one-to-one. Only `data/**` imports Prisma (auth uses Better-Auth's adapter). Only `data.tx(fn)` opens transactions. Only `data/system/**` is viewer-less. Only `fetch/` makes outbound HTTP. `apps/web` never imports `apps/server`, and its import order is `routes → features → relay, ui, theme`.
- **AD-2 Policy chokepoint.** The `policy/` builders `visibleLists`, `visibleItems`, `visibleFriendRequests` and `visibleInvites` take a non-null Viewer. The named Item scopes are `itemById`, `listPageItems`, `archivedItems`, `orderingItems` and `unreadItems`. Every read ANDs a builder, and a miss returns null. Users are reachable only by `user(username)`, `node(id)`, as children of visible rows, or `admin.users`. `addableLists = visibleLists`. The write predicates (`canAddToList`, `canEditItem`, `canDeleteItem`, `canSetItemState`, `canReact`, `canManageList`) run inside `data.tx` after `SELECT … FOR UPDATE`, before validation, and a false result gives `NOT_FOUND`. No builder branches on the Admin role.
- **AD-3 Field audiences.** `policy/fields.ts` gives every SDL field exactly one audience (`PARENT`, `OWNER`, `SELF`, `ADMIN`, `VIEWER`), and CI fails on drift. The `OWNER` fields are `Item.isRead`, `ReactionGroup.users`, `List.unreadCount`, `List.visibility`, `List.access` and `List.archivedItems`. Only views leave `data/`, and Owner fields are null for non-Owners. There is no `Item.updatedAt`. The capability flags are `viewerCanEdit`, `viewerCanDelete`, `viewerCanSetState` and `viewerIsOwner`. Optimistic updates write `OWNER` fields only when `viewerIsOwner`.
- **AD-4 State transitions** are server-owned: `isRead`, `isDone` and `archivedAt` columns. Done sets Read. Edits never touch state. Unarchive never re-stamps.
- **AD-5 Server-owned sort orders** (table per surface, all ending `id desc`). The lists index is computed per request from policy scopes with a `groupBy`. It has three per-role DB tests.
- **AD-6 Friendship and access.** Pair-keyed `Friendship` (`userAId < userBId`, `CHECK` plus unique index) and a status-less `FriendRequest`. A reverse send accepts. A unique violation retries once. `ListAccess` requires friendship at write time. `PRIVATE_HAS_NO_ACCESS`. Set-private, access insert and settings save all hold the List row lock. Unfriending is transactional. Losing access nulls `homeListId` and `lastAddedListId`.
- **AD-7 Deletion via schema.** `Item.authorId` is `SetNull`. User → Lists, Friendships, FriendRequests, ListAccess, Reactions and Invites cascade. `invitedById` is `SetNull`. An Admin can't be deleted. List delete cascades. The User pointers are `SetNull` and resolved through `visibleLists`. `createItems` sets `lastAddedListId`. LinkPreview rows are swept, never cascaded.
- **AD-8 Shared package.** It holds the SDL (`packages/shared/schema/*.graphql`) and the rules: the username pattern, password min, schemes, emoji set, length limits, `parseShare`, `normalizeUrl`/`previewKey`, `reactionGroups`/`applyReaction`, `safeRedirect`, `UserErrorCode` and `ITEMS_ALL`. The server always re-validates.
- **AD-9 GraphQL conventions.** Error codes are `UNAUTHENTICATED`, `NOT_FOUND` and `INTERNAL`, with a byte-identical `NOT_FOUND`. Mutations take an `input` and return `{ nodes, userErrors }`. Deletes return `deleted<Type>Id`. Nullable lookups. A `node(id)` registry. Global IDs. `Viewer` has no id. `User` has a minimal shape. `Query.admin` is null for non-Admins. `ITEMS_ALL` connections. All-or-nothing `createItems`. Signed-out access only for `inviteIsValid`. The transport is POST JSON only, with multipart, batching and introspection off in prod, CSRF prevention and graphql-armor limits (15/10/2000). `extensions.viewerId` on every response.
- **AD-10 Client data rules.** The `viewer` query is the only auth state. `features/auth/api.ts` is the only `/api/auth` caller. Each auth change gets a new Relay Environment plus a `BroadcastChannel("sl-auth")` message. A viewerId mismatch or `UNAUTHENTICATED` sends the User to sign-in with `redirect`. Routes load `network-only` through `loadQuery` (preload intent, stale 0, refs disposed). The shell refetches on every navigation. One `AddItemModal`, opened through `openAddItem`. Every mutation is optimistic with an exact revert and toast, except the named loading-button ones. One updater per mutation, `mutation-effects.md`, fixed connection keys. Service worker: autoUpdate, static precache only, denylist `/graphql /api/* /media/* /healthz`, `share_target` GET `/share`. `safeRedirect`.
- **AD-11 Authentication.** Better-Auth with the Prisma mysql transactional adapter and the core ID generator. Endpoint allowlist: exactly `POST sign-in/username`, `sign-up/email` and `sign-out`, with path-normalization rejects and a rebuilt request. Everything else gets the shared 404. Account actions are GraphQL mutations calling `auth.api.*` (`verifyPassword` first; `changeEmail` without verification; `revokeOtherSessions`). Column ownership. A sign-up body-key allowlist. `username` is lowercased and `displayUsername` keeps the typed form. Username plugin limits. Sessions last 30 days with a 1-day `updateAge`, no cookie cache, and an HttpOnly/Secure/Lax cookie, with refreshed `Set-Cookie` forwarded. `core/clientIp` handles trusted proxies. DB-backed rate limit with a sign-in custom rule. Per-IP limits on `verifyPassword`, `inviteIsValid` and `resolveLinkPreview`.
- **AD-12 Admin role.** The custom `admin` role grants only list, get, set-password, delete and revoke. `adminUserIds` is never set. Plugin routes are blocked. `cli/create-admin` uses a bootstrap marker (lint-guarded, accepted only while no admin exists). `resetUserPassword` uses a CSPRNG password, revokes sessions and returns the password once. Admin data comes from `data/system/admin` after `isAdmin`. Invite URLs are built from `PUBLIC_BASE_URL`.
- **AD-13 Invite sign-up.** Invite model (a ≥128-bit random id is the token, 7-day expiry, `socialist-invite` plugin). `hooks.before` checks without consuming: a bad Invite gives the shared 404, and field errors use `USER_ERRORS`. `databaseHooks.user.create.before` claims the Invite with a delete of exactly 1 row, inside the adapter tx. `onboarding.ensure` is idempotent (first private List, `firstListId`, Friendship with the inviter, `onboardedAt`) and also runs on session resolve.
- **AD-14 Outbound fetch and previews.** `safeFetch` wraps guarded-fetch: connect-time address checks, 5 redirects re-checked, ~8 s deadline, streamed body cap, content-type allowlist. `ensurePreview` is the only writer (upsert on `previewKey`, single-flight, max 2 concurrent). Items join on `linkUrlHash`. Missing metadata is stored as no preview, and `TRANSIENT` failures get one retry by the sweep. A single metascraper file, lint-guarded. `resolveLinkPreview` returns `{ title, imageUrl } | null`, never errors, and takes ≥1 s. Create and edit call it fire-and-forget. sharp → WebP (≤800 px, ≤200 KB, concurrency 1), written atomically. `/media` authorization goes through `itemById` or a 1-hour session grant, with an identical 404 and fixed headers. A daily and startup sweep.
- **AD-15 Inert content and headers.** React text only, with `dangerouslySetInnerHTML` banned by lint. `href` only after scheme validation, with `noopener noreferrer` and `_blank`. Self-hosted assets. No `ColorSchemeScript`. The exact CSP via Hono `secureHeaders`. A Playwright check for no CSP violations on first load.
- **AD-16 Deployment.** One multi-stage image, built in CI for `linux/amd64` (the deploy target), from a Dockerfile that stays multi-arch-capable. Hono serves the SPA, `/graphql`, `/api/auth/*`, `/media/*` and `/healthz` (DB ping). Env config is validated at startup and exits if invalid (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `PUBLIC_BASE_URL`, `TRUSTED_PROXIES`, `MEDIA_DIR`, `PORT`). `migrate` and `create-admin` are separate commands. Binary/case-sensitive collation. Pool ~5. musl or jemalloc. pnpm `allowBuilds` for sharp, re2 and `@prisma/engines` only. Heap cap. SIGTERM drain. Pino JSON with redaction and no query strings. Docker Compose MariaDB for dev and tests. Vite proxy, no CORS. One browserslist/`build.target` for FR-36. CI runs Oxlint (boundaries), typecheck, Relay and codegen drift, the audience-table check, DB-free tests, the MariaDB suite, Playwright and the image build.
- **AD-17 Test tiers.** MariaDB only where the logic is SQL (data layer, API authz suite, `/media` authz, constraints, cascades, `CHECK`, locks and races, collation, the sign-up tx), with one DB per run and a database per worker. Everything else is DB-free. **Per new type or field, written before the resolver:** `node(id)` from a stranger, nested data, field audience, ID guessing, no session, and the mutation payload as a Contributor. **Standing suites:** admin escalation (including blocked `/api/auth/*` paths and normalization variants), sign-up (forbidden keys, mismatched `displayUsername`, forced `linkAccount` failure, concurrent Invite), access race, safeFetch SSRF, proxy spoof, sliding session, lists-index per-role.
- **Consistency conventions.** Glossary naming. One ID generator. UTC `DATETIME(3)`, ISO scalar. Viewer first in data and policy functions. `data.tx` for multi-row writes. One `showToast()`. Shared validators. One Mantine theme module with `--sl-*` variables. CSS-only motion with timer unmounts. Per-request Pino child. Oxfmt + Oxlint.
- **Open items (verify at scaffold).** Each is settled by the first story that touches it:
  - OI-1: Better-Auth transactional sign-up (the fallback is `claimedAt` plus release after 5 minutes).
  - OI-2: `CHECK` with cascading FKs on MariaDB 12.3 (the fallback is pair order enforced in `data/friendship` plus a test).
  - OI-3: guarded-fetch body and deadline handling.
  - OI-4: Relay, vite-plugin-relay, Vitest wiring, and TanStack `loadQuery` preloading with disposal.
  - OI-5: Prisma 7 and sharp RSS on 1 vCPU / 1.5 GB.
  - OI-6: Oxfmt on `.graphql` files (format natively, or exclude).

### UX Design Requirements

From `EXPERIENCE.md`, `DESIGN.md` and `build-notes.md`. Where they conflict, the spines win over the build notes.

- UX-DR1: **Mantine theme module.** `primaryColor: 'orange'` with shade 5 in both modes. Custom `orange`, `gold`, `blue` arrays, and warm `gray` and `dark` arrays replacing Mantine's. Self-hosted Nunito variable font (400–900) with emoji fallbacks. Text defaults to `sm`. `defaultRadius: 'sm'`. `defaultColorScheme: 'auto'` with no toggle and no `ColorSchemeScript`. `respectReducedMotion: true`. `cssVariablesResolver` emits `--sl-*` role variables for light and dark. The colour-mapping overrides cover body, placeholder, dimmed, default border, anchor, input and checkbox borders, input background, checkbox colours, pills and hovers. `variantColorResolver` gives the bordeaux label on filled orange and handles the danger variant. Card hover is gated on `@media (hover: hover)`. The focus ring override replaces Mantine's orange ring.
- UX-DR2: **Global reduced-motion rule**, verbatim from build-notes. Every animated element rests in its end state.
- UX-DR3: **Phosphor icons only**, per the DESIGN.md icon table.
- UX-DR4: **Top bar.** Sticky and orange in both modes. Wordmark → home page. Nav: Lists, Friends, and Admin (Admin only), with `aria-current`. Add item button (bordeaux with gold text) and avatar menu (Account, Sign out with no confirmation). Below `sm` the nav is icon-only with tooltips. Below `xs` Add item is icon-only, named "Add item". The Friends badge uses the on-top-bar variant and carries the accessible name "Friends, N friend request(s)". The top bar re-scopes the focus ring and hover overlay. Signed-out pages show the wordmark only.
- UX-DR5: **Toasts.** A single `showToast()` with `role: 'status'`. Success (blue) and error (cherry) fills via `classNames`. A progress line at 50% foreground. Undo as an outline button in the toast. A re-scoped focus ring. The copy tables S1–S22 and E1–E9 are verbatim. Actions whose motion shows the result get no success toast.
- UX-DR6: **Empty states** M1–M9, with the copy and CTA actions from EXPERIENCE.md. A medium cat or monkey party illustration (generated SVG placeholder, flat palette fills, white sticker outline) except for the inline M7 and M8.
- UX-DR7: **Load-error state.** It replaces page content with an illustration, the E9 line and a "Try again" button that refetches. The top bar and static titles stay. Data-titled headers become part of the error state.
- UX-DR8: **Skeleton loading.** Animated Mantine Skeletons inside real card frames, shaped to the layout (header plus 4–6 cards). Static titles and actions stay real. No page spinners. The List page and lists index show skeletons on every visit.
- UX-DR9: **Shared 404 page** for every not-found or not-allowed case (unknown or inaccessible List, Item or Invite, old profile URL, non-Owner on the archive URL, non-Admin on the Admin URL), with the M9 copy and the right CTA for signed-in or signed-out.
- UX-DR10: **Card frame and card stack.** A 1px border, bordeaux-tinted shadow (deeper neutral in dark), 4px radius and hover/focus-within tint. Spacing is the stack's `padding-bottom` wrapper, not `gap`. No dividers. Cards are used everywhere (List cards, Friends rows, Admin rows), with no tables.
- UX-DR11: **Page header**, off-card. Title, byline linking to the Profile, Visibility icon and ⋮ (Owner only). Sub-pages get a "← {List name}" back link.
- UX-DR12: **User name link.** SemiBold, never blue, underlined on hover or focus. A deleted author renders as plain "deleted user".
- UX-DR13: **⋮ menu.** Options the User can't use are hidden. An empty menu isn't rendered and takes no space. Delete-type options come last after a divider, in danger colour. Item ⋮ order is Mark read/unread · Archive/Unarchive · Edit · Delete, following the role table in EXPERIENCE.md.
- UX-DR14: **Delete confirmation dialog.** It names the thing, states the consequence and says "This can't be undone." Cancel is focused by default, and the danger button names the action. Copy is plain (no emoji). Confirming is optimistic, and a failure restores the thing with E8.
- UX-DR15: **Modal pattern.** Modals never stack. Header has a title and close ×, with no Cancel button. Save is right-aligned under the fields. Below `sm` modals are full-screen with Save in the flow. Focus is trapped and returns to the trigger.
- UX-DR16: **Form validation.** Runs on blur and on submit, never per keystroke. Errors appear inline in danger colour. Hints show before typing. "Pick at least one list." for an empty List(s).
- UX-DR17: **List card.** The name is the link, and the card itself isn't clickable. Byline "By me" / "By {Owner}". Owner rows add bold-when-unread, the gold unread badge ("N unread"), the Visibility icon and ⋮. Other rows show only the name and byline and reserve no space.
- UX-DR18: **Item card.** Anatomy: checkbox · content (title line, URL line, preview, meta, reactions) · ⋮. Titles clamp at 2 lines. The meta line reads "Added by {name}/me · {relative time}", with relative-time rules (now, m, h, d up to 6d, short date, year if not current) and the exact time in `title`. No nested interactives.
- UX-DR19: **Unread treatment (Owner only).** Wash, left stripe and border, and a gold dot that is a "Mark read" button with a hit area. A text-only title line is itself the button. A visually hidden "Unread" label. Rendered only when `isRead === false`.
- UX-DR20: **Done checkbox.** The Owner gets a Mantine Checkbox labelled "Done: {title}". The Contributor gets an `aria-hidden`, non-focusable span with visually hidden "Done" / "Not done" text and no hover. Done titles are struck through and dimmed. A CSS particle flourish (≤800 ms, ~10 spans, unmounted on a timer).
- UX-DR21: **Mark Read motion** (~400 ms dot pop, fade and slide) and its reverse. Link-open deferral: mark Read on `click` and on `auxclick` with button 1, and play the motion on `visibilitychange` or after 300 ms if the tab is still visible. Links carry a visually hidden "(opens in new tab)".
- UX-DR22: **Archive exit and Unarchive/Undo insert motion.** A `grid-template-rows` wrapper (~300 ms exit, ~400 ms insert) with `overflow: hidden` only while `data-motion` is set, unmounted on a timer. Undo restores the card to its old spot.
- UX-DR23: **Reactions UI.** Chips show only existing reactions with counts, plus an add-reaction button (`smiley` + `plus`). A Popover picker with the set 😹 😻 🙀 😿 😼 😽 🙈 🙉 🙊. Tapping a chip toggles your reaction, and selected chips get the selected style. For the Owner only, a who-reacted tooltip on hover, focus or long-press (closes after 3 s or on the next tap; suppresses the click, callout and context menu). Accessible names like "😹 3: Alice, Carol, you".
- UX-DR24: **Link preview** panel. Thumbnail (76×50 phone, 104×64 desktop), title clamped to 2 lines, domain in meta. With no data, a plain link and no panel.
- UX-DR25: **Visibility icon** per level (`eye-slash`, `mailbox`, `users-three`) with a tooltip and accessible name ("Private" / "Shared: friends see only their own items" / "Shared: friends see all items"). Focusable, at icon-button size.
- UX-DR26: **Add Item modal.** Title "Add item". Field order Link → preview → Title → List(s). Link is autofocused. Title shows a loading indicator during autofill. List(s) is a MultiSelect. The M7 inline empty state replaces the body when there are no Lists. Submit is "Add item" with a loading state. Full-screen on phone. Closing doesn't prompt. Edit mode reuses the modal (title and link only).
- UX-DR27: **List settings modal.** Name, then a Visibility `Radio.Group` with one-line explanations, then the access MultiSelect (shown only for shared levels). The no-Friends state disables the field with "No friends to share with yet" and a link. Before saving, a Private warning: "Heads up: saving as Private clears the access list. {names} will lose access."
- UX-DR28: **Accessibility floor.** WCAG 2.2 AA where feasible. Targets ≥24 px (40 px on touch, 32 px on desktop). A visible focus ring everywhere. Icon-only controls keep accessible names. Usable at 320 px width and 200% zoom with no sideways scrolling. Escape closes the topmost overlay.
- UX-DR29: **Voice.** Silly and clear. Deletes, declines and removals are plain. Never count at people (no streaks or leaderboards, SM-C1).
- UX-DR30: **App icon and favicon.** The wordmark split "Socia"/"List" in bordeaux on orange, exported as PNG or outlined SVG at 512, 192, apple-touch and favicon sizes.
- UX-DR31: **Sign in form.** Username, password, "Sign in", and the forgotten-password line. One general error that keeps the username and clears the password. Rate-limit copy with no attempt count.
- UX-DR32: **Sign up form.** "You're invited to SociaList! 🎉" with no inviter data. Username, email and password, with hints shown before typing. "Create account" with a loading state.
- UX-DR33: **Friends page and Profile variants.** Requests, Sent and Friends sections, each alphabetical. Empty sections are hidden, and M5 shows when all are empty. Four Profile variants (non-Friend, incoming-request, Friend, Self). Accept is primary. Decline, Cancel and Cancel request are outline.
- UX-DR34: **Account and Admin pages.** Account has username, email, password and Home page, each saving on its own. Admin has two stacked sections, Invite links then Users, as card stacks. The new password is shown once with Copy and a "won't be shown again" note.
- UX-DR35: **Responsive.** Mantine default breakpoints. A centred content column at `content-max-width` on `≥ sm`, and a phone gutter. Targets switch on pointer type, not width.

### FR Coverage Map

| Req | Epic | Note |
|---|---|---|
| FR-1 | E3 | Create Invite |
| FR-2 | E3 | List and delete Invites, auto-delete on use |
| FR-3 | E3 | Invite sign-up and onboarding |
| FR-4 | E1 | Sign in and out, session required |
| FR-5 | E5 | Change username, password and email |
| FR-6 | E5 | Admin user stats, password reset |
| FR-7 | E4 | Profile page (Core; formerly Cut-3) |
| FR-8 | E4 | Send Friend request from the Profile |
| FR-9 | E4 | Friends page and badge |
| FR-10 | E4 | Cancel request (Profile or Sent list) |
| FR-11 | E4 | Accept or decline |
| FR-12 | E4 | Remove Friend, with the read-time backstop |
| FR-13 | E5 | Admin deletes a User |
| FR-14 | E2 | Create List |
| FR-15 | E2 | Rename List |
| FR-16 | E2 | Delete List |
| FR-17 | E2 | Lists index (orders extended in E4 and E7) |
| FR-18 | E4 (private, shared-open), E7 (shared-limited) | Visibility and access list |
| FR-19 | E4 (shared-open), E7 (shared-limited) | Viewer-scoped List page |
| FR-20 | E2 | Add Item (share-route redirect in E9) |
| FR-21 | E2 | Link scheme allowlist |
| FR-22 | E8 | Link previews |
| FR-23 | E8 | Title autofill |
| FR-24 | E2 | Edit Item (archived rule in E6, preview refresh in E8) |
| FR-25 | E2 | Delete Item (archived rule in E6) |
| FR-26 | E6 | Read status |
| FR-27 | E6 | Done |
| FR-28 | E6 | Item menu state actions |
| FR-29 | E6 | Archive and the Archived items page |
| FR-30 | E10 | Reactions |
| FR-31 | E2 | Add item button on every screen |
| FR-32 | E2 | Pre-selection |
| FR-33 | E2 | New Item appears without a reload |
| FR-34 | E1 | Installable PWA |
| FR-35 | E9 | Share target |
| FR-36 | E1 (matrix, build target, Playwright projects); every epic keeps it green | Browser support |
| FR-37 | E11 | Choose a home page |
| FR-38 | E11 | Home-page fallback |
| FR-39 | E1 | create-admin CLI, no in-app path to Admin |
| NFR-1 | E1 (chokepoint), then an AC on every story that adds a type, field or endpoint | Server-side authz |
| NFR-2 | E1 (byte-identical NOT_FOUND, shared 404), then every story | Identical not-found |
| NFR-3 | E1 | App-level sign-in throttling, trusted proxies |
| NFR-4 | E1 (hashing, log redaction), E5 (reset shown once) | Passwords |
| NFR-5 | E1 | HTTPS-only headers, CSP |
| NFR-6 | E1 (lint ban, safe href), E2 (user text), E8 (preview text) | Inert content |
| NFR-7 | E1 (safeFetch + SSRF suite), E8 (applied to previews) | SSRF |
| NFR-8 | E1 (no third parties), E2 (private by default), E5 (email audience), E6 (Read and Archived) | Private by default |
| NFR-9 | E1 | 30-day sliding session |
| NFR-10 | E1 (RSS baseline, OI-5), E8 (re-measured with preview load) | Footprint |
| NFR-11 | E1 (network-only routes), E2 | Changes on load, no push |

## Epic List

### Epic 1: A secure, deployable SociaList the Admin can sign in to
The builder can deploy one container, run `migrate` and `create-admin`, and sign in as the Admin in an installable PWA. All the security rails are in place: the server shell, CI, the MariaDB harness, the policy/data chokepoint, Better-Auth with its endpoint allowlist and the GraphQL transport. Every later story builds on these, so this epic also settles all six verify-at-scaffold items (OI-1 to OI-6).
**FRs covered:** FR-4, FR-34, FR-36, FR-39 · **NFRs:** NFR-1 to NFR-11 (foundations) · **Settles:** OI-1 to OI-6
**Notes:** This is the only technical-first epic, as you asked. Its user value is "the Admin can stand the instance up and sign in". The schema is limited to what the chokepoint needs: User and auth tables, List, ListAccess and Friendship (so OI-2's `CHECK` is settled here). OI-1 is settled on the create-admin path, whose forced-`linkAccount`-failure test proves the transaction boundary that E3 then reuses. `safeFetch` and its SSRF suite land here (OI-3), so the riskiest code is proven early even though previews are Cut-2. If previews (E8) are cut, it stays as an unused, tested module.

### Epic 2: Lists and adding Items
A User creates, renames and deletes Lists, sees them in the lists index and adds Items (title plus optional link) to one or more Lists from the Add Item button on every screen. The author can edit Items, and the author or Owner can delete them. At this point only the Owner can see a List, so the Admin uses it alone; the first List comes from `create-admin` onboarding.
**FRs covered:** FR-14, FR-15, FR-16, FR-17, FR-20, FR-21, FR-24, FR-25, FR-31, FR-32, FR-33
**Notes:** Item state (Read, Done, Archived) is not added yet, and the List page orders by `createdAt desc, id desc`. User names render as plain text until E4 adds Profiles.

### Epic 3: Admin invites friends and they join
The Admin creates, lists, copies and deletes Invite links. A friend with a valid Invite signs up and lands on their own private first List page (built in E2), already Friends with the Admin.
**FRs covered:** FR-1, FR-2, FR-3

### Epic 4: Profiles, Friends and shared Lists
Every user name links to a Profile (non-Friend, incoming request, Friend and Self variants). From a Profile, Users send, cancel, accept and decline Friend requests and remove Friends, and the Friends page gathers requests, sent requests and Friends. An Owner shares a List as shared-open with chosen Friends, who then see it in their lists index, on the Owner's Profile and in their Add Item picker. Unfriending revokes access at once.
**FRs covered:** FR-7, FR-8, FR-9, FR-10, FR-11, FR-12, FR-18 (private and shared-open), FR-19 (shared-open)
**Notes:** FR-7 moved from the Cut-3 tier into Core (`scope-tiers.md` updated), so the old fallback (a username box on the Friends page) is never built. Neither the design nor the architecture has that box. The story order is: Profile shell and `user(username)` → requests → Friends page → shared-open access → the Profile's List card stack → unfriend. The access race standing suite and the lists-index per-role tests (Owner and shared-open) are introduced here.

### Epic 5: Account self-management and Admin oversight
A User changes their username, password and email. The Admin sees live per-User stats, resets a password (shown once, sessions revoked) and deletes a User with the FR-13 cascade.
**FRs covered:** FR-5, FR-6, FR-13
**Notes:** This comes after E2 to E4 so the stats and the delete cascade work on real Lists, Items and Friendships. **End of the Core tier.**

### Epic 6: Owner Item states: Read, Done, Archived  *(Cut-3)*
The Owner sees what's new (unread dot and badge counts), ticks Items Done, and archives Items with Undo, then finds them on the Archived items page. Contributors never see any Read signal.
**FRs covered:** FR-26, FR-27, FR-28, FR-29
**Notes:** Adds `isRead`, `isDone` and `archivedAt`, the Owner sort order and `List.unreadCount`. Tightens the FR-24 and FR-25 archived rules.

### Epic 7: Shared-limited Lists  *(Cut-2)*
The Owner can choose shared-limited, so each Friend on the access list sees and orders only their own Items.
**FRs covered:** FR-18 (shared-limited), FR-19 (shared-limited)

### Epic 8: Link previews and title autofill  *(Cut-2)*
`http(s)` Items show a stored title and image preview served from SociaList itself, and an empty Title fills in from the link.
**FRs covered:** FR-22, FR-23, FR-24 (preview refresh on edit) · **NFRs:** NFR-7, NFR-10

### Epic 9: Android share target  *(Cut-2)*
On Android Chrome, sharing from any app opens the filled-in Add Item modal, signing in first if needed.
**FRs covered:** FR-35, FR-20 (share-route redirect rules)

### Epic 10: Reactions  *(Cut-1)*
Anyone who can see an Item reacts with the fixed emoji set, and the Owner can see who reacted.
**FRs covered:** FR-30

### Epic 11: Choose a home page  *(Cut-1)*
A User sets the lists index or one List as their home page, with a silent fallback when that List goes away.
**FRs covered:** FR-37, FR-38

## Epic 1: A secure, deployable SociaList the Admin can sign in to

The builder can deploy one container, run `migrate` and `create-admin`, and sign in as the Admin in an installable PWA. Every security rail later stories rely on is in place and under CI. This epic settles OI-1 to OI-6.

### Story 1.1: Monorepo scaffold with the CI quality gate

As the builder,
I want a pnpm monorepo with lint, format, typecheck and DB-free tests running in CI,
So that every later change starts from enforced module boundaries and a green gate.

**Acceptance Criteria:**

**Given** a fresh clone
**When** I run `pnpm install` and the root `check` script
**Then** the workspace has `apps/web`, `apps/server` and `packages/shared` laid out per the Structural Seed, pinned to the Stack table versions
**And** pnpm `allowBuilds` lists only `sharp` and `re2` (AD-16).

**Given** the Oxlint config
**When** a fixture file imports across a boundary that AD-1's table forbids (for example `policy` → `data`, `apps/web` → `apps/server`, or a non-`data/**` file → the Prisma client)
**Then** lint fails with a boundary error
**And** the config mirrors AD-1's table one-to-one, with `core/` and `packages/shared` importable everywhere.

**Given** the lint config
**When** code uses `dangerouslySetInnerHTML`, or imports a `metascraper-*` package or `@metascraper/helpers` outside the single allowed file
**Then** lint fails (AD-14, AD-15, NFR-6).

**Given** a `.graphql` file in `packages/shared/schema`
**When** `oxfmt` runs
**Then** it formats the file natively, or `.graphql` is excluded from Oxfmt with the reason noted in the config, which settles **OI-6**.

**Given** a push or PR
**When** CI runs
**Then** it runs Oxlint, typecheck and the DB-free Vitest suite, and fails on any error
**And** the browserslist and Vite `build.target` are defined once, from the FR-36 matrix (current and previous majors of Safari, Chrome and Firefox).

**Given** the server packages
**When** CI runs the Vitest suites
**Then** v8 coverage is reported for `policy/`, `data/` and `services/`, as the input to the ≥80% line-coverage gate in the test design (TEA test-design-qa, Exit Criteria).

### Story 1.2: The server boots in a container with validated config, strict headers and a health check

As the deployer,
I want one image that refuses to start misconfigured, serves strict headers and reports DB health,
So that I can run SociaList behind Traefik with confidence (NFR-5, NFR-10).

**Acceptance Criteria:**

**Given** the image is started
**When** any of `DATABASE_URL`, `BETTER_AUTH_SECRET`, `PUBLIC_BASE_URL`, `TRUSTED_PROXIES`, `MEDIA_DIR` or `PORT` is missing or invalid
**Then** the process logs which key is invalid (never its value) and exits non-zero (AD-16).

**Given** a valid config and a reachable MariaDB 12.3
**When** I run the image's `migrate` command, then start the app
**Then** `migrate` applies forward-only Prisma migrations and exits, and starting the app never runs migrations
**And** the database's default collation is case-sensitive or binary.

**Given** the app is running
**When** I `GET /healthz`
**Then** it returns 200 after pinging the DB, and 503 when the DB is unreachable.

**Given** any response from the app
**When** I inspect its headers
**Then** the CSP is exactly the AD-15 string, and the standard `secureHeaders` set (HSTS, `nosniff`, `frame-ancestors 'none'`, referrer policy) is present (NFR-5).

**Given** a request
**When** it is logged
**Then** Pino writes one JSON line per request from a per-request child with a request ID, the path has no query string, and passwords, cookies, `authorization`, `set-cookie` and reset payloads are redacted (NFR-4).

**Given** the app receives SIGTERM
**When** requests are in flight
**Then** it drains them, closes the Prisma pool (about 5 connections) and exits.

**Given** CI
**When** it runs
**Then** it builds the multi-stage image for `linux/amd64` (the deploy target) on a musl base (or with jemalloc) with a Node heap cap, from a Dockerfile that stays multi-arch-capable
**And** `docker/` holds a Compose file that runs MariaDB 12.3 for dev and tests.

### Story 1.3: MariaDB test harness

As the builder,
I want a fast MariaDB-backed test tier that runs only where logic lives in SQL,
So that constraint, race and authz tests run against the real database without slowing every test (AD-17).

**Acceptance Criteria:**

**Given** the test command for the DB tier
**When** it runs
**Then** it starts (or reuses) one MariaDB per run, migrates once, and gives each Vitest worker its own database
**And** DB tests live in a separate project from the DB-free suite, and CI runs both.

**Given** a DB test that needs isolation
**When** it runs
**Then** the harness provides helpers to seed Users, Lists and Friendships through `data/` and `data/system/`, never through raw Prisma in test bodies.

**Given** the binary collation
**When** a collation test inserts `Bob` and looks up `bob`
**Then** it shows that case-insensitive lookups only work through lowercasing (AD-16), as the baseline for FR-3's case-insensitive uniqueness.

**Given** time-dependent rules (Invite expiry, session `updateAge` and expiry, `items30d`, the preview sweep, the 1-hour media grant, rate-limit windows)
**When** a test needs a different "now"
**Then** a `core/clock` module is the only source of the current time in app code, policy-relevant queries take `now` from it rather than SQL `NOW()`, and the harness provides helpers to set the clock and to age Better-Auth session and rate-limit rows (TEA TC-1).

**Given** the seed helpers
**When** a DB test or Playwright global setup needs state
**Then** factories exist for `user`, `friendPair`, `list({ visibility, access })`, `item({ author, list, state })` and `invite({ expiresAt })`, with values randomized and unique per worker, plus a persona fixture (`owner`, `contributor`, `friendNotOnList`, `exFriend` with a stale access row, `stranger`, `admin`, signed out)
**And** they live in test-only code outside `apps/server/src`, are never reachable over HTTP, and are not in the production image (TEA TC-2).

**Given** a standing suite that tests a race (concurrent Invite use, set-private against add-access, the friend-request retry)
**When** it runs
**Then** a harness helper opens two connections, holds the row lock on the first, asserts the second transaction blocks, then releases it, so the interleaving is forced rather than left to timing (TEA TC-5, R-025).

### Story 1.4: GraphQL transport and error contract

As the builder,
I want `/graphql` locked down, with one error contract and an audience table enforced by CI,
So that no later resolver can leak through transport quirks or unlisted fields (AD-3, AD-9, NFR-1, NFR-2).

**Acceptance Criteria:**

**Given** a request to `/graphql`
**When** it isn't `POST` with `content-type: application/json`
**Then** the Hono guard returns 405 (wrong method) or 415 (wrong content type)
**And** Yoga runs with multipart off, batching off, introspection off in production, CSRF prevention on, and graphql-armor limits of 15 aliases, depth 10 and 2000 tokens.

**Given** any GraphQL error
**When** it is returned
**Then** it carries exactly one code: `UNAUTHENTICATED`, `NOT_FOUND` or `INTERNAL`, with Yoga's own errors mapped by a plugin
**And** `NOT_FOUND` is byte-identical for missing, forbidden, malformed and wrong-type IDs
**And** an error's `extensions` carry only `code`, with no request ID, timestamp or timing, so byte-identical comparisons hold (TEA TC-7).

**Given** any response
**When** it is returned
**Then** `extensions.viewerId` is present (`null` while signed out).

**Given** a signed-out request
**When** its root selection is anything other than exactly `inviteIsValid(id)`
**Then** a Yoga plugin rejects it with `UNAUTHENTICATED` before execution. `inviteIsValid` itself arrives in Story 3.4.

**Given** the SDL in `packages/shared/schema/*.graphql`
**When** CI runs
**Then** the server resolver codegen and the Relay compiler both read only that SDL, and their drift checks fail on uncommitted output
**And** the audience check fails if any field in the SDL is missing from `policy/fields.ts`, or any `fields.ts` entry is missing from the SDL, or any field has no audience or a wildcard.

**Given** `node(id)`
**When** the ID doesn't decode to a registered type (`List`, `Item`, `User`, `FriendRequest`, `Invite`, each wired as its story lands)
**Then** it returns `null`.

### Story 1.5: Better-Auth with the endpoint allowlist and the restricted admin role

As the builder,
I want Better-Auth configured so that only three auth endpoints are reachable and the admin role grants almost nothing,
So that no request path can create, promote or impersonate an Admin (FR-39, AD-11, AD-12).

**Acceptance Criteria:**

**Given** the Prisma schema
**When** migrations run
**Then** the Better-Auth tables (user, session, account, verification, rate limit) exist with app columns as `additionalFields` with `input: false`. Columns whose target tables don't exist yet are added by their stories.
**And** every ID comes from the `core/ids` generator (≥128-bit random).

**Given** Better-Auth's config
**When** it is built
**Then** it uses `prismaAdapter(prisma, { provider: "mysql", transaction: true })`, `baseURL` and `trustedOrigins` set to `PUBLIC_BASE_URL`, the username plugin (`minUsernameLength: 1`, `maxUsernameLength: 32`, `usernameValidator` from `packages/shared`), `minPasswordLength: 10` from `packages/shared`, and the admin plugin
**And** the admin plugin's `admin` role grants only `user: [list, get, set-password, delete]` and `session: [revoke]`, `user` is `ac.newRole({})`, and `adminUserIds` is never set.

**Given** a request to `/api/auth/*`
**When** it is anything other than `POST sign-in/username`, `POST sign-up/email` or `POST sign-out`
**Then** it gets the shared 404
**And** paths containing `%`, `//`, `..`, a trailing `/` or uppercase are rejected the same way
**And** an allowed request is rebuilt from `PUBLIC_BASE_URL` plus the path, keeping only the `cookie`, `content-type` and `origin` headers.

**Given** `POST sign-up/email`
**When** it is called before Epic 3 adds Invites
**Then** it returns the shared 404 for every body.

**Given** the **admin escalation standing suite**
**When** it runs in CI
**Then** every blocked admin-plugin action (`create`, `set-role`, `update`, `set-email`, `set-phone`, `impersonate`, `ban`) and every blocked `/api/auth/*` path, including its normalization variants, is rejected.

### Story 1.6: Viewer-scoped policy and data chokepoint

As the builder,
I want the visibility builders, the field-audience views and `data.tx` in place over the List, access and Friendship tables,
So that every later read and write goes through one viewer-scoped path (AD-2, AD-3, AD-6, NFR-1).

**Acceptance Criteria:**

**Given** the Prisma schema
**When** migrations run
**Then** `List` (`ownerId`, `name`, `visibility` enum `PRIVATE | SHARED_LIMITED | SHARED_OPEN` defaulting to `PRIVATE`, `createdAt`), `ListAccess(listId, userId)` and `Friendship(userAId, userBId)` exist, with a unique pair index and cascades per AD-7
**And** `Friendship` enforces `userAId < userBId` with a `CHECK` in migration SQL alongside its cascading foreign keys. If MariaDB 12.3 rejects that combination, pair order is enforced in `data/friendship` with the unique index and a DB test instead. Either way, the outcome and its constraint test settle **OI-2**.

**Given** `policy/`
**When** I read its exports
**Then** `visibleLists(viewer)` is a Prisma `where` that admits the Owner, or a viewer who is on the access list, a Friend of the Owner, and looking at a List whose `visibility` is `SHARED_LIMITED` or `SHARED_OPEN`
**And** builders take a non-null `Viewer`, and none branches on role.

**Given** DB tests for `visibleLists`
**When** they run
**Then** they show that the Owner sees their List, a stranger doesn't, an access-listed Friend sees a shared List, an access-listed User who is no longer a Friend doesn't (the FR-12 backstop), and nobody else sees a private List with a stale access row.

**Given** `data/`
**When** code outside `data/**` needs rows
**Then** it gets view objects built by mapper functions, never Prisma rows
**And** `data.tx(fn)` is the only way to open a transaction, and `data/friendship` is the single helper for pair keys and Friendship checks.

**Given** `data/system/onboarding.ensure(userId)`
**When** it runs twice for the same User
**Then** in one transaction holding the User row lock, it creates one private first List, sets `firstListId` (`SetNull`) and `onboardedAt`, and creates a Friendship with `invitedById` only when present
**And** the second run changes nothing (AD-13).

### Story 1.7: `create-admin` bootstraps the first Admin

As the deployer,
I want a one-time command that creates the first Admin,
So that the instance has an Admin and no web request ever can (FR-39, AD-12, AD-13).

**Acceptance Criteria:**

**Given** no Admin exists
**When** I run `create-admin` from the image with a username, email and password
**Then** inside one `runWithTransaction` it sets the bootstrap marker in `auth/signupContext`, calls `createUser({ role: 'admin' })`, `linkAccount` with the hashed password, and `onboarding.ensure`
**And** the Admin can later sign in with that password, which is stored only as a salted slow hash (NFR-4).

**Given** an Admin already exists
**When** I run `create-admin` again
**Then** the bootstrap marker is rejected and no User is created.

**Given** a forced `linkAccount` failure in a DB test
**When** `create-admin` runs
**Then** no User row and no first List exist afterwards, which proves Better-Auth's adapter shares the transaction with the hooks. The proven mechanism, or the AD-13 fallback (`claimedAt` plus delete in `create.after` plus a 5-minute release), is recorded in the story and settles **OI-1** for Story 3.5.

**Given** the lint config
**When** any module other than `cli/` sets the bootstrap marker
**Then** lint fails.

**Given** `databaseHooks.user.create.before`
**When** a User is created by anything other than `/sign-up/email` or the bootstrap marker
**Then** it throws.

### Story 1.8: Sign in, sign out and sliding sessions

As a User,
I want to sign in with my username and password, stay signed in while active, and sign out,
So that I'm never asked for a password just to add an Item (FR-4, NFR-3, NFR-9).

**Acceptance Criteria:**

**Given** valid credentials
**When** I `POST sign-in/username`
**Then** I get an `HttpOnly`, `Secure`, `SameSite=Lax` session cookie with `expiresIn` 30 days, `updateAge` 1 day, and `cookieCache` off.

**Given** a session
**When** the GraphQL middleware resolves it with `auth.api.getSession`
**Then** any refreshed `Set-Cookie` is forwarded, and the **sliding session standing test** shows the cookie extends after `updateAge`
**And** a session with `onboardedAt` null runs `onboarding.ensure`.

**Given** `Query.viewer: Viewer`
**When** I'm signed in
**Then** it returns `{ user { id, username }, role, email }` with no `id` on `Viewer`, `username` showing `displayUsername`, and `extensions.viewerId` set
**And** `fields.ts` gives all of `Viewer` the `VIEWER` audience and `User.id` / `User.username` the `PARENT` audience.

**Given** the AD-17 per-type tests for `Viewer` and `User`
**When** they run
**Then** they cover `node(id)` on a User from a stranger's session, ID guessing, no session (`UNAUTHENTICATED`), and that no `User` field exposes email or role.

**Given** repeated failed sign-ins from one client
**When** the DB-backed limit and the `/sign-in/username` custom rule trip
**Then** the app returns 429. The reverse proxy plays no part (NFR-3).

**Given** `core/clientIp`
**When** the socket peer isn't in `TRUSTED_PROXIES`
**Then** `X-Forwarded-For` is overwritten with the peer before Better-Auth runs, and the **proxy-spoof standing test** shows a spoofed header from an untrusted peer is ignored.

**Given** the sign-in rate limit
**When** this story sets it
**Then** the attempt count and window are recorded as numbers in the story and asserted by the 429 test.

**Given** tests that sign in from parallel workers
**When** they run
**Then** the test config's `TRUSTED_PROXIES` admits the test runner, each worker sends its own `X-Forwarded-For`, and a harness helper clears the rate-limit table, so no test trips a limit it didn't intend to (TEA TC-4).

**Given** I'm signed in
**When** I `POST sign-out`
**Then** the session is revoked, and the next GraphQL request returns `UNAUTHENTICATED`.

### Story 1.9: Web app scaffold with the theme, routing and the shared 404

As the builder,
I want the SPA wired with Relay, TanStack Router and the Mantine theme,
So that every feature page starts from one data pattern and one visual system (AD-10, UX-DR1 to UX-DR3, UX-DR9).

**Acceptance Criteria:**

**Given** `apps/web`
**When** it builds and its Vitest suite runs
**Then** `vite-plugin-relay`, the Relay compiler, file-based TanStack routes and Vitest with a Relay mock environment all work together
**And** a sample route loads its query with `loadQuery` in its loader (`network-only`, `defaultPreload: 'intent'`, `defaultPreloadStaleTime: 0`), and a test shows the query ref is disposed on navigation away, which settles **OI-4**.

**Given** the theme module
**When** the app renders
**Then** it applies UX-DR1: custom orange, gold, blue, gray and dark arrays, the self-hosted Nunito variable font, `sm` body text, the `sm` radius, `defaultColorScheme: 'auto'` with no `ColorSchemeScript`, `respectReducedMotion`, `--sl-*` role variables from `cssVariablesResolver`, the focus-ring override, the `variantColorResolver` bordeaux label and danger variant, and the colour-mapping overrides
**And** the global reduced-motion rule from build-notes is present verbatim (UX-DR2), and icons come only from Phosphor (UX-DR3).

**Given** the Vite dev server
**When** it proxies `/graphql`, `/api` and `/media` to the server
**Then** no environment uses CORS (AD-16).

**Given** an unknown route
**When** it renders
**Then** the shared 404 shows the 🙈 monkey placeholder illustration, the M9 line, and a CTA to Sign in when signed out or Back to your lists when signed in (UX-DR9)
**And** the page uses the signed-out top bar (wordmark only) when signed out.

**Given** `packages/shared`
**When** `safeRedirect` is tested
**Then** it accepts only paths matching `^/(?![/\\])` that resolve to the same origin, and rejects `//evil`, `/\evil`, absolute URLs and `javascript:`.

### Story 1.10: Production SPA serving and the Playwright harness

As the builder,
I want the container to serve the built SPA and a Playwright harness running against it in three browser engines,
So that real-stack browser checks, starting with CSP, run in CI (FR-36, AD-15, AD-16, NFR-8).

**Acceptance Criteria:**

**Given** the production image
**When** I request any non-API path
**Then** Hono serves the built static assets and the SPA fallback on `PORT`, from the same origin as `/graphql`, `/api/auth/*`, `/media/*` and `/healthz`
**And** every font, icon and illustration is bundled, and the app makes no third-party requests and loads no analytics (NFR-8).

**Given** the Playwright harness
**When** CI runs it
**Then** it starts the real stack (the built image or the server plus a built SPA, with the test MariaDB) and runs projects for Chromium, Firefox and WebKit, plus a mobile viewport for phone-primary flows (FR-36)
**And** Playwright global setup seeds personas (Users, Friendships, shared Lists, access rows, Items) through the Story 1.3 seed helpers, not only Users (TEA TC-2).

**Given** the first-load check
**When** Playwright opens the shared 404 page
**Then** the page renders and records no CSP violations (AD-15).

### Story 1.11: Sign-in page and the auth client

As a User,
I want to sign in from a friendly page and get back to where I was going,
So that I can get into SociaList without friction or confusing errors (FR-4, AD-10, UX-DR31).

**Acceptance Criteria:**

**Given** I'm signed out and open any app URL
**When** the page loads
**Then** I'm sent to `/sign-in?redirect=<path+query>`, and after signing in I return there if `safeRedirect` accepts it, otherwise to `/`.

**Given** the sign-in form (username, password, "Sign in")
**When** I submit wrong credentials
**Then** I see "Hmm, that username and password don't match. Try again?", my username is kept and my password cleared
**And** a 429 shows "Whoa, that's a lot of tries! Take a breather and try again in a few minutes. 🙈", with no attempt count
**And** the form shows "Forgot your password? Give the Admin a nudge and they'll sort you out.", and Sign in shows a loading state while it waits.

**Given** `features/auth/api.ts`
**When** sign-in succeeds
**Then** it is the only caller of `/api/auth/*`, using plain `fetch`. It creates a new Relay Environment and posts `auth-changed` on `BroadcastChannel("sl-auth")`, and other open tabs reload
**And** `apps/web` never imports `better-auth/client` or `better-auth/react`.

**Given** any GraphQL response
**When** `extensions.viewerId` differs from the Environment's, or `UNAUTHENTICATED` arrives
**Then** the client disposes the Environment and goes to sign-in with the redirect.

**Given** a Playwright real-stack flow
**When** a seeded User signs in from a deep link
**Then** they land on that deep link.

### Story 1.12: Signed-in app shell with the top bar and sign-out

As a User,
I want a consistent top bar on every signed-in page, with a way to sign out,
So that I always know where I am and can leave safely (FR-4, UX-DR4, UX-DR28).

**Acceptance Criteria:**

**Given** I'm signed in
**When** any page renders
**Then** the sticky orange top bar shows the wordmark (linking to `/`) and the avatar (initials, accessible name "{name}, account menu"), and the content column follows UX-DR35
**And** the top bar re-scopes the focus ring and hover overlay to their on-top-bar values
**And** the nav slots (Lists, Friends, Admin) and Add item are added by the epics that create their pages, with `aria-current` on the current page and icon-only below `sm`.

**Given** the avatar menu
**When** I open it
**Then** it offers Account and Sign out. Account is hidden until Story 5.1.

**Given** I choose Sign out
**When** it completes, with no confirmation
**Then** `features/auth/api.ts` signs out, creates a new Relay Environment, broadcasts `auth-changed`, and I land on Sign in
**And** a Playwright real-stack flow shows the previous User's data is not visible after sign-out.

**Given** the shell's `viewer` query
**When** I navigate between routes
**Then** it refetches on every navigation (AD-10)
**And** `/` renders a "Lists" page placeholder until Story 2.2.

### Story 1.13: Toasts, skeletons and the load-error state

As a User,
I want feedback that is consistent and friendly when things save, load or fail,
So that I always know what happened (UX-DR5, UX-DR6, UX-DR7, UX-DR8, UX-DR10, UX-DR29).

**Acceptance Criteria:**

**Given** `ui/showToast()`
**When** a success or error toast is shown
**Then** it is the only toast entry point, passes `role: 'status'`, uses the success (blue) or error (cherry) fills through `classNames`, shows the progress line at 50% foreground (never via `opacity`), re-scopes the focus ring to the toast foreground, and supports an optional Undo outline button
**And** a component test shows the toast is announced politely.

**Given** the shared card frame and card stack in `ui/`
**When** they render
**Then** cards have the 1px border, bordeaux-tinted shadow (deeper neutral in dark), 4px radius and a hover/focus-within tint gated on `(hover: hover)`, and stack spacing comes from a `padding-bottom` wrapper, not `gap` (UX-DR10).

**Given** a data route whose query is loading
**When** it renders
**Then** it shows animated Skeletons inside real card frames, shaped like the page (header plus 4–6 cards). Static titles and actions stay real, with no page spinner (UX-DR8).

**Given** a data route whose query fails (server error or network drop)
**When** it renders
**Then** the top bar and static titles stay, and the content is replaced by the load-error state: a medium illustration placeholder, "Something went sideways 🙀 Try again in a moment." and a "Try again" button that refetches (UX-DR7).

**Given** the shared `ui/EmptyState` component
**When** a page or section has nothing to show
**Then** it renders a centred medium illustration, one line in `body-md` and an optional primary CTA on the page body (not in a card), and its inline variant (used by M7 and M8) drops the illustration
**And** generated SVG placeholders for every illustrated state (M1–M6, M9 and the load-error state) are bundled: flat palette fills, white sticker outline, cats and monkeys with a party theme, one set for both modes, and the Story 1.9 shared 404 switches to the M9 one (UX-DR6).

**Given** UI copy
**When** any toast, empty state or error line is rendered
**Then** its text comes from one copy module holding S1–S22, E1–E9 and M1–M9 verbatim from EXPERIENCE.md, the delete, decline and removal strings carry no emoji, and no copy counts at people (UX-DR29, SM-C1).

### Story 1.14: Installable PWA

As a User,
I want to install SociaList from my browser menu,
So that it opens like an app on my phone (FR-34, AD-10, UX-DR30).

**Acceptance Criteria:**

**Given** the production build
**When** I open it in a supporting browser
**Then** the web manifest (`start_url: /`, name "SociaList") and service worker make it installable, with no in-app install prompt.

**Given** the app icons
**When** they are generated
**Then** the 512, 192, apple-touch and favicon sizes all show the "Socia" / "List" wordmark, left-aligned in bordeaux on orange, exported as PNG or outlined SVG, not live text (UX-DR30).

**Given** the service worker
**When** it is registered
**Then** it uses `registerType: 'autoUpdate'` and `injectRegister: 'script'`, precaches static assets only, and has `navigateFallbackDenylist` covering `/graphql`, `/api/*`, `/media/*` and `/healthz`, none of which are runtime-cached
**And** a test shows that after sign-out, reloading offline serves no List or User data.

**Given** behaviour Playwright WebKit can't reproduce (iOS Safari PWA install, `BroadcastChannel`, the link-open `visibilitychange` deferral, the Android share target)
**When** this story ships
**Then** `docs/release-checklist.md` exists with a manual real-device checklist: on iOS Safari, install the PWA, sign in and add an Item; on Android Chrome, install and share a link into the Add Item modal (once Epic 9 ships). Each release records the date, devices and result (TEA R-021, P2-022).

### Story 1.15: `safeFetch` and the SSRF standing suite

As the builder,
I want the only outbound HTTP path built and proven against SSRF before any feature uses it,
So that the riskiest network code is settled early (NFR-7, AD-14).

**Acceptance Criteria:**

**Given** `fetch/safeFetch`
**When** it is the only module making outbound HTTP
**Then** it wraps `guarded-fetch` pinned to exactly 0.3.0, and lint (AD-1) bans outbound HTTP elsewhere.

**Given** the **safeFetch SSRF standing suite** (DB-free, DNS stubbed)
**When** it runs
**Then** it rejects at connect time: `localhost`, loopback, private ranges, link-local, cloud metadata (`169.254.169.254`), IPv6-mapped IPv4, IP literals, a name that resolves to private, a DNS-rebinding name (public then private), and a redirect to a private address
**And** it re-checks every redirect hop, up to 5, and fails on the 6th.

**Given** a slow or huge response
**When** the body exceeds the cap or the overall deadline (about 8 s, with an `AbortSignal` covering the body) passes
**Then** the fetch aborts. The size and time cases pass, which settles **OI-3** (or documents the wrapper added around guarded-fetch to make them pass).
**And** the page and image body caps are recorded as numbers in the story, and the size cases assert them.

**Given** a response
**When** its content type is anything but `text/html` (for page fetches) or `image/*` (for image fetches)
**Then** it is rejected.

### Story 1.16: Resource baseline on the target box

As the deployer,
I want measured memory figures for the container,
So that I know SociaList fits beside my other apps on 1 vCPU and 1.5 GB (NFR-10).

**Acceptance Criteria:**

**Given** the production image with Prisma 7 and `sharp` loaded (concurrency 1, cache off)
**When** I measure idle RSS, and peak RSS during a scripted burst of sign-ins, GraphQL reads and a sample `sharp` WebP re-encode
**Then** the figures, the heap cap and the method are recorded in the repo's ops notes, and they fit the NFR-10 budget, which settles **OI-5**
**And** if they don't fit, the story records the mitigation chosen (heap cap, allocator, pool size) and the re-measured result.

## Epic 2: Lists and adding Items

A User creates, renames and deletes Lists, sees them in the lists index and adds Items (a title and an optional link) to one or more Lists from the Add item button on every screen. The author edits an Item, and the author or the Owner deletes it. Lists are private in this epic, so the Admin uses them alone, starting from the first List that `create-admin` onboarding made.

### Story 2.1: Open a List page

As a User,
I want a page for each of my Lists,
So that I can open a List and see what's on it (FR-19, NFR-2, UX-DR9, UX-DR11, UX-DR25).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `List` (`id`, `name`, `owner: User!`, `createdAt`, `visibility`, `viewerIsOwner`), `list(id): List` and the `List` entry in the node registry
**Then** `fields.ts` lists each field, with `visibility` as `OWNER` and the rest as `PARENT`
**And** the AD-17 per-type tests are written before the resolvers: `node(id)` and `list(id)` from a stranger's session, nested `owner`, the `visibility` audience, ID guessing, and no session.

**Given** I open `/lists/$listId` for a List I own (for example the Admin's onboarding first List)
**When** it loads (`network-only` through `loadQuery`, with skeletons on every visit)
**Then** the off-card page header shows the List name, the byline "By me" and the Visibility icon (`eye-slash`, tooltip and accessible name "Private")
**And** the M2 empty state shows "Nothing here yet! Toss in your first item." with its illustration placeholder. Its CTA is hidden until Story 2.6.

**Given** a List I can't see, or an ID that doesn't exist or is malformed
**When** I open its URL
**Then** I get the shared 404, and the GraphQL responses are byte-identical (NFR-2).

**Given** the query fails
**When** the page renders
**Then** the header area is part of the load-error state (UX-DR7).

### Story 2.2: See all my Lists in the lists index

As a User,
I want one page listing my Lists,
So that I can find and open any of them (FR-17, AD-5, UX-DR17).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `Viewer.lists` (connection key `Viewer_lists`)
**Then** `fields.ts` gives it the `VIEWER` audience, and a DB test shows it returns only Lists in `visibleLists(viewer)`.

**Given** I own Lists
**When** I open the lists index (`/lists`, reached from the new top-bar "Lists" nav link with the `list-checks` icon and `aria-current`)
**Then** each List shows as a List card: the name is the link to its List page, the byline reads "By me", and the Visibility icon shows. The card itself isn't clickable, with no nested interactives
**And** Lists are ordered on the server by `List.createdAt desc, id desc` (no Items exist yet). The client never sorts.

**Given** `/` or the wordmark
**When** I open it
**Then** it goes to the lists index, replacing the Story 1.12 placeholder.

**Given** I own zero Lists
**When** I open the lists index
**Then** the "Lists" title stays and M1 shows "No lists yet! Make one and let the party begin." The CTA and "+ New list" are wired in Story 2.3.

**Given** the page is loading
**When** it renders
**Then** it shows List-card skeletons on every visit.

### Story 2.3: Create a List

As a User,
I want to create a List by naming it,
So that I have a new place for Items (FR-14, NFR-8, UX-DR15, UX-DR16).

**Acceptance Criteria:**

**Given** the lists index
**When** I tap "+ New list" (outline, `plus` icon), or the M1 CTA "Create your first list"
**Then** the New list modal opens with a required Name field. It follows the modal pattern: title and close ×, no Cancel button, full-screen below `sm`, focus trapped and returned.

**Given** a valid name
**When** I tap "Create"
**Then** `createList` creates a private List (NFR-8), the button shows loading until the server confirms, and I land on the new List's page with its M2 empty state and the S8 toast "Fresh list, ready to fill 🎉".

**Given** an empty or too-long name
**When** I leave the field or submit
**Then** an inline error shows under Name (shared length limits from `packages/shared`), and the server returns the same rule as a `userError`.

**Given** the `createList` payload
**When** a test inspects it
**Then** it re-reads the new List through `visibleLists`, and `mutation-effects.md` records its connection edit (`Viewer_lists`).

### Story 2.4: Rename a List from List settings

As an Owner,
I want to rename my List,
So that its name stays accurate (FR-15, UX-DR13, UX-DR27).

**Acceptance Criteria:**

**Given** a List I own
**When** I open the page-header ⋮ or the lists-index row ⋮ ("List menu")
**Then** it offers "List settings". Options are added as their stories land, and a ⋮ with no options isn't rendered and takes no space.

**Given** the List settings modal
**When** I change Name and Save
**Then** `updateListSettings` applies optimistically, the modal closes, and the S9 toast "List settings saved 👍" shows. On failure the name reverts and E6 shows
**And** the Visibility and access fields are added in Story 4.6.

**Given** `updateListSettings`
**When** a non-Owner calls it for a List they can or can't see
**Then** `canManageList` fails inside `data.tx` after the List row lock and the result is `NOT_FOUND`, checked before validation
**And** the per-mutation authz tests cover a stranger and no session.

### Story 2.5: Delete a List

As an Owner,
I want to delete a List after confirming,
So that finished Lists go away for everyone (FR-16, AD-7, UX-DR14).

**Acceptance Criteria:**

**Given** the List ⋮
**When** I choose "Delete", which comes last, after a divider, in danger colour
**Then** the shared delete confirmation dialog opens with the title "Delete '{name}'?", the body "All its Items will be removed for everyone. This can't be undone.", Cancel focused by default, and a "Delete list" danger button.

**Given** I confirm
**When** `deleteList` runs
**Then** the List and every Item and `ListAccess` row on it are removed by cascade (DB test; Reactions join the cascade in Epic 10). The payload returns `deletedListId`, and the S10 toast "List deleted." shows
**And** deleting from the List page navigates to the lists index, while deleting from the lists index removes the row optimistically.

**Given** the delete fails
**When** the error returns
**Then** the row reappears on the lists index with E8 "Couldn't delete that. Try again.", without navigating back.

**Given** a non-Owner or a missing List
**When** `deleteList` is called
**Then** it returns `NOT_FOUND`.

**Given** another tab has the deleted List open
**When** it next loads
**Then** it shows the shared 404.

### Story 2.6: Add a text Item from the Add item button

As a User,
I want one tap from anywhere to add an Item to a List,
So that adding is the easiest thing in the app (FR-20, FR-31, FR-33, AD-10, UX-DR18, UX-DR26).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `Item` (`id`, `title`, `author: User` nullable, `createdAt`, `viewerCanEdit`, `viewerCanDelete`), `List.items(first)` (connection key `ListPage_items`, `ITEMS_ALL`), `Viewer.addableLists` (`Viewer_addableLists`), `createItems(input: { listIds, title, link })` and the `Item` node
**Then** `fields.ts` covers each field, and the AD-17 per-type tests are written first: `node(id)` on an Item from a stranger, nested `List.items`, ID guessing and no session. There is no `Item.updatedAt`. The Contributor-payload cases are added in Stories 4.8 and 4.9, when Contributors first exist.

**Given** any signed-in screen
**When** I tap the top-bar "Add item" button (bordeaux with gold text, `plus` icon, icon-only below `xs` with the accessible name "Add item")
**Then** the single shell-mounted `AddItemModal` opens through `openAddItem()`, loads `viewer.addableLists` `network-only`, and shows the title "Add item" and the fields Title and List(s). Link is added in Story 2.7
**And** on a phone it is full-screen, with no sideways scrolling at 320px and controls reachable one-handed (FR-31).

**Given** a title and one List
**When** I tap "Add item"
**Then** `createItems` runs `canAddToList` inside `data.tx` under the List lock, creates the Item with me as author, and the button shows loading until the server confirms
**And** the S2 toast "Added to {List} 📝" shows and I go to that List, where the new Item is at the top without a reload (FR-33, prepended into `ListPage_items` only).

**Given** the List page
**When** Items exist
**Then** they render as Item cards ordered `createdAt desc, id desc` by the server: the title clamps at 2 lines, and the meta line reads "Added by me · {relative time}" (now, m, h, d up to 6d, then a short date, with the year when it isn't the current one) with the exact time in `title`
**And** the M2 CTA "Add your first item" opens Add Item with this List pre-selected.

**Given** the lists index
**When** an Item is added
**Then** on the next load the List's place follows its newest Item, else `List.createdAt` (AD-5). The Owner-outcome **lists-index standing test** is added here.

**Given** an empty Title or no List chosen
**When** I submit
**Then** inline errors show ("Pick at least one list." for List(s)), and on a server failure the modal stays open with my input and E5 shows.

### Story 2.7: Links on Items

As a User,
I want to add a link with a title,
So that I can share pages, emails and phone numbers safely (FR-20, FR-21, NFR-6, AD-15, UX-DR21).

**Acceptance Criteria:**

**Given** the Add Item modal
**When** it opens
**Then** Link is the first field and is autofocused, followed by Title and List(s).

**Given** a link whose scheme isn't `http:`, `https:`, `mailto:` or `tel:` (for example `javascript:`, `data:` or `vbscript:`)
**When** I leave the field or submit
**Then** the inline error "That link won't fly here. Try one starting with http, https, mailto or tel." shows, and the server rejects the same input with a `userError` using the shared validator.

**Given** an Item with a link
**When** it renders
**Then** the title is the link (ink, underlined only on hover or focus) and the URL line shows below it (blue, underlined, single-line ellipsis). Both open in a new tab with `rel="noopener noreferrer"` and carry a visually hidden "(opens in new tab)"
**And** an `href` is emitted only after the shared scheme validator passes.

**Given** titles, List names and usernames containing markup such as `<img onerror>`
**When** they render anywhere
**Then** they appear as inert text (NFR-6), and a component test proves it.

**Given** an Item without a link
**When** it renders
**Then** it is text-only, with plain title text.

### Story 2.8: Pre-select the right List

As a User,
I want the List I most likely mean to be already picked,
So that adding takes as few taps as possible (FR-32, AD-7, AD-10).

**Acceptance Criteria:**

**Given** I open Add Item on `/lists/$listId` for a List in my `addableLists`
**When** the modal opens
**Then** List(s), a MultiSelect, is pre-selected with that List, taken only from the route match.

**Given** I add an Item
**When** `createItems` succeeds
**Then** it sets my `lastAddedListId` in the same transaction, and the payload returns `viewer { lastAddedList }`
**And** `Viewer.lastAddedList` is resolved through `visibleLists`, so a List I can no longer see gives `null` (AD-7), and `fields.ts` gives it the `VIEWER` audience.

**Given** I open Add Item anywhere else
**When** my `lastAddedList` is in `addableLists`
**Then** it is pre-selected. Otherwise nothing is, and I can pick freely.

**Given** I have no Lists to add to
**When** the modal opens
**Then** the M7 inline state "No lists to add to yet." with a "Create a list" button replaces the form body. The button closes Add Item and opens the New list modal, and the header and close stay.

**Given** the picker
**When** it lists Lists
**Then** they come in lists-index order from the server.

### Story 2.9: Add to several Lists at once

As a User,
I want to send one Item to several Lists in one go,
So that I don't repeat myself (FR-20, AD-7, AD-9).

**Acceptance Criteria:**

**Given** I choose several Lists in List(s)
**When** I submit
**Then** one all-or-nothing `createItems` creates an independent copy on each List, with `canAddToList` checked for every List under its lock, and the payload returns each new edge with its List
**And** if any List fails the check, no copy is created and the result is `NOT_FOUND`.

**Given** a multi-List add
**When** it succeeds
**Then** `lastAddedListId` is set to the first submitted List
**And** the S3 toast "Sent to {n} lists 🎁" shows and I stay on the page I was on. Any loaded List page among the targets shows its new Item at the top (FR-33).

**Given** one of several copies
**When** it is edited or deleted later
**Then** the other copies are unchanged (DB test).

### Story 2.10: Edit my Item

As an Item's author,
I want to fix the title or link of my Item,
So that mistakes don't stick (FR-24, AD-2, AD-4, UX-DR13).

**Acceptance Criteria:**

**Given** an Item I authored
**When** I open its Item ⋮ ("Item menu")
**Then** it offers Edit, driven by `viewerCanEdit`.

**Given** I choose Edit
**When** the Add Item modal opens in edit mode
**Then** it shows only Link and Title (no List picker), and Save shows loading until the server confirms. On success the S4 toast "All fixed up ✨" shows. On failure the modal stays open with my input and E5 shows.

**Given** `updateItem`
**When** anyone other than the author calls it, the Owner included
**Then** `canEditItem` fails inside `data.tx` and the result is `NOT_FOUND`
**And** an AD-17 test shows the payload re-reads the Item through `itemById`.

**Given** an edit
**When** it saves
**Then** it changes only the title and link. No other column is touched (AD-4 groundwork for E6).

### Story 2.11: Delete an Item

As an Item's author or the List's Owner,
I want to delete an Item,
So that unwanted Items can go (FR-25, UX-DR13, UX-DR14).

**Acceptance Criteria:**

**Given** an Item where `viewerCanDelete` is true (I'm the author or the Owner)
**When** I open Item ⋮
**Then** "Delete" shows last, after a divider, in danger colour, and the ⋮ keeps the order Edit · Delete.

**Given** I choose Delete
**When** I confirm in the shared delete dialog ("Delete this item? This can't be undone.", Cancel focused, a "Delete item" danger button)
**Then** the card is removed optimistically, `deleteItem` returns `deletedItemId`, and the S7 toast "Item deleted." shows. On failure the card returns and E8 shows.

**Given** `deleteItem`
**When** anyone else calls it
**Then** `canDeleteItem` fails and the result is `NOT_FOUND`.

**Given** an Item with no ⋮ options for me
**When** it renders
**Then** no ⋮ is rendered and the content column fills the width.

## Epic 3: Admin invites friends and they join

The Admin creates, copies and deletes one-time Invite links. A friend with a valid Invite signs up and lands on their own private first List, already Friends with the Admin. Every bad Invite looks like one that never existed.

### Story 3.1: Admin-only Admin page

As the Admin,
I want an Admin page that only I can reach,
So that system controls are mine alone (FR-1, AD-9, AD-12, UX-DR9, UX-DR34).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `Query.admin: AdminQueries`
**Then** it resolves to `null` unless `policy.isAdmin(viewer)`, and `fields.ts` gives all of `AdminQueries` the `ADMIN` audience
**And** the AD-17 audience test shows that a non-Admin session and no session both get `null` and `UNAUTHENTICATED` respectively.

**Given** I'm the Admin
**When** any page renders
**Then** the top bar shows an "Admin" nav link (`lock` icon, `aria-current`, icon-only below `sm` with a tooltip), and `/admin` renders the page title "Admin" with an empty "Invite links" section heading.

**Given** a non-Admin User
**When** they open `/admin`
**Then** they get the shared 404, and their top bar shows only two nav items.

**Given** the admin role
**When** content builders run for the Admin
**Then** the Admin is an ordinary viewer for Lists, Items and Users. A DB test shows the Admin can't see a stranger's private List.

### Story 3.2: Create and copy Invite links

As the Admin,
I want to create an Invite link with an optional description and copy it,
So that I can text a friend a way in (FR-1, AD-12, AD-13).

**Acceptance Criteria:**

**Given** the Prisma schema and Better-Auth
**When** this story adds the `Invite` model (`id` as the ≥128-bit random token, `description`, `createdById` cascading on User delete, `createdAt`, `expiresAt = createdAt + 7d`), declared by a `socialist-invite` Better-Auth server plugin
**Then** `Invite` is a Node (`id`, `description`, `url`, `status`, `createdAt`) scoped by `visibleInvites` (the Admin only), `AdminQueries.invites` lists them `createdAt desc, id desc`, and `fields.ts` covers each field
**And** the AD-17 per-type tests are written first: `node(id)` on an Invite from a non-Admin, ID guessing, no session, and the `createInvite` payload as a non-Admin.

**Given** the Invite links section
**When** I enter an optional description and tap "Create invite"
**Then** `createInvite` returns the new Invite, the button shows loading until the server confirms, a new card shows the description, "pending" and a Copy button, and the S18 toast "Invite ready! 🎟️" shows. On failure the button stops loading, E9 shows and nothing is created.

**Given** an Invite card
**When** I tap Copy
**Then** the URL, built from `PUBLIC_BASE_URL`, is copied and the S19 toast "Copied! Go share it around 🐒" shows.

**Given** a non-Admin
**When** they call `createInvite`
**Then** they get `NOT_FOUND`.

**Given** no Invites exist
**When** the section renders
**Then** M8 "No invites out right now." shows inline, with a "Create invite" CTA that focuses the section's create control.

### Story 3.3: Invite status, expiry and deletion

As the Admin,
I want to see which Invites are pending or expired and delete any of them,
So that I control who can still join (FR-1, FR-2, NFR-2, UX-DR14).

**Acceptance Criteria:**

**Given** an Invite older than 7 days
**When** the Admin page loads
**Then** its card shows "expired". Younger Invites show "pending".

**Given** an Invite card
**When** I tap Delete and confirm the plain delete dialog ("Delete this invite? This can't be undone.", Cancel focused, a "Delete invite" danger button)
**Then** it is removed optimistically, `deleteInvite` returns `deletedInviteId`, and the S20 toast "Invite deleted." shows. On failure the card returns and E8 shows.

**Given** a deleted Invite
**When** anyone requests it by `node(id)` or later uses its link
**Then** the response is byte-identical to an ID that never existed (NFR-2).

**Given** a non-Admin
**When** they call `deleteInvite` on any ID
**Then** they get `NOT_FOUND`.

### Story 3.4: Check an Invite link while signed out

As a person with an Invite link,
I want the link to open a sign-up page only while it is valid,
So that dead links say nothing about who invited me (FR-3, NFR-2, AD-9, AD-11).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `inviteIsValid(id): Boolean!`
**Then** it is the only root field that runs signed out, enforced by the Story 1.4 plugin
**And** it reads through `data/system` (viewer-less), returning only a boolean.

**Given** an Invite that is expired, used, deleted, unknown or malformed
**When** `inviteIsValid` runs
**Then** it returns `false` with an identical response for each case, and a test asserts byte equality.

**Given** repeated `inviteIsValid` calls from one client IP
**When** they exceed the limit
**Then** further calls are throttled per `clientIp` (AD-11)
**And** the attempt count and window are recorded as numbers in the story and asserted by the throttle test.

**Given** `/sign-up/$inviteId`
**When** `inviteIsValid` is `false`
**Then** the page renders the shared 404 with the signed-out top bar.

**Given** a valid Invite
**When** the page renders
**Then** it shows the heading "You're invited to SociaList! 🎉" and no inviter or other data. The form arrives in Story 3.6.

### Story 3.5: Invite-gated sign-up transaction

As a person with a valid Invite,
I want my sign-up to create my account, my first List and my Friendship with the inviter, all or nothing,
So that I never end up half-joined and the Invite is never wasted (FR-3, AD-11, AD-13, AD-17).

**Acceptance Criteria:**

**Given** `POST sign-up/email`
**When** `hooks.before` runs
**Then** it consumes nothing and checks, in order: the body keys are only `{ username, email, password, name, inviteId }`; the Invite exists and is unexpired (else the shared 404); the username matches the shared pattern and is free ignoring case; the email is free; and the password is at least 10 characters
**And** field failures throw `APIError("BAD_REQUEST", { code: "USER_ERRORS", userErrors })` using the shared `UserErrorCode`
**And** it sets `displayUsername` to the username as typed, `username` to its lowercase form, `name` to the username, and lowercases and trims the email.

**Given** the checks pass
**When** `databaseHooks.user.create.before` runs for `/sign-up/email`
**Then** it deletes the Invite for that `id` with `expiresAt > now` through `getCurrentAdapter`, requires exactly 1 row deleted, and returns `{ data: { invitedById } }`. If OI-1 chose the fallback in Story 1.7, the `claimedAt` mechanism applies instead.

**Given** the User is created
**When** `user.create.after` runs
**Then** `onboarding.ensure` creates the private first List, sets `firstListId`, creates the Friendship with the inviting Admin and sets `onboardedAt`. A failure is caught and logged, never fails the response, and is retried on the next session resolve.

**Given** the **sign-up standing suite** (DB tier)
**When** it runs
**Then** each forbidden body key and a mismatched `displayUsername` are rejected, a forced `linkAccount` failure leaves the Invite in place and creates no User, and two concurrent sign-ups on one Invite let exactly one succeed.

**Given** usernames differing only in case
**When** the second one signs up
**Then** it is rejected as taken (collation DB test). The "username taken" and "email in use" errors are the accepted NFR-2 exceptions, shown only to holders of a valid Invite.

**Given** the Admin page
**When** an Invite is used
**Then** it no longer appears there (FR-2).

### Story 3.6: Sign-up page

As a person with a valid Invite,
I want a simple sign-up form that tells me exactly what to fix,
So that I can join in one go and land on my first List (FR-3, AD-10, UX-DR16, UX-DR32).

**Acceptance Criteria:**

**Given** a valid Invite
**When** the sign-up page renders
**Then** it shows Username, Email and Password with hints before typing (username: 1–32 letters, numbers, `_` or `-`; password: at least 10 characters) and a "Create account" button.

**Given** I leave a field or submit
**When** the shared validators fail
**Then** the error shows under that field, never on every keystroke.

**Given** the server returns `USER_ERRORS` (for example the username is taken, ignoring case)
**When** the response arrives
**Then** each error shows under its field and the rest of the form is kept.

**Given** I submit valid fields
**When** sign-up succeeds
**Then** "Create account" shows loading until then, `features/auth/api.ts` creates a new Relay Environment and broadcasts `auth-changed`, and I navigate to `viewer.firstList`, my private first List with its M2 empty state
**And** `Viewer.firstList` is resolved through `visibleLists`, with the `VIEWER` audience.

**Given** a Playwright real-stack flow
**When** the Admin creates an Invite and a new person signs up with it
**Then** they land on their first List, a DB check shows they are Friends with the Admin, and the same link then shows the shared 404.

## Epic 4: Profiles, Friends and shared Lists

Every user name links to a Profile. From Profiles and the Friends page, Users send, cancel, accept and decline Friend requests and remove Friends. An Owner shares a List as shared-open with chosen Friends, who then see it, add to it and find it on the Owner's Profile. Unfriending revokes access at once. Shared-limited stays unavailable until Epic 7.

### Story 4.1: Profile pages

As a User,
I want a Profile page for every User, keyed by username,
So that I can look someone up and see my own Lists in one place (FR-7, AD-2, AD-9, UX-DR33).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `user(username): User` (an exact case-insensitive match on the lowercased username), `User.viewerRelationship` (`SELF | FRIEND | OUTGOING_REQUEST | INCOMING_REQUEST | NONE`) and `User.lists` (connection key `UserProfile_lists`, scoped by `visibleLists(viewer)`, in lists-index order)
**Then** `fields.ts` covers each field, and the AD-17 tests are written first: a stranger's session reading another User's `User.lists` sees only Lists visible to them, nested `owner`, ID guessing, and no session
**And** no other User collection exists (AD-2).

**Given** the Profile route keyed by username (path fixed in this story, for example `/u/$username`)
**When** I open my own Profile
**Then** the Self variant shows my display username and a List-card stack of all my Lists, with no friend controls and no ⋮. With no Lists, M6 "No lists to peek at yet." shows.

**Given** another User's Profile
**When** we aren't Friends
**Then** the non-Friend variant shows their display username. Its Friend controls arrive in Story 4.3.

**Given** an unknown username
**When** I open its Profile URL
**Then** I get the shared 404. Username existence is the accepted NFR-2 exception for signed-in Users (FR-7).

**Given** the page is loading or fails
**When** it renders
**Then** it shows skeletons, or the load-error state with the header area included (data-titled page).

### Story 4.2: User names link to Profiles

As a User,
I want every user name in the app to open that User's Profile,
So that I can get from "who added this" to that person in one tap (FR-7, FR-13, UX-DR12).

**Acceptance Criteria:**

**Given** a shared `ui` user-name link component
**When** it renders a User
**Then** it shows `displayUsername` as a SemiBold link at the surrounding text size, never blue, underlined only on hover and focus, linking to that User's Profile.

**Given** an Item whose `author` is `null`
**When** its meta line renders
**Then** it shows plain "deleted user" (`user-link-deleted`), not a link.

**Given** every existing place a user name appears (List page and List-card bylines "By {Owner}", Item meta lines "Added by {name}")
**When** they render
**Then** they use the component. Self references stay "By me" / "Added by me", and later surfaces (Friends rows, Admin rows) adopt it as they land.

**Given** a component test
**When** a username contains markup
**Then** it renders as inert text (NFR-6).

### Story 4.3: Send and cancel a Friend request

As a User,
I want to send a Friend request from someone's Profile and take it back,
So that I can connect with people I know (FR-8, FR-10, AD-6).

**Acceptance Criteria:**

**Given** the Prisma schema
**When** this story adds `FriendRequest(userAId, userBId, fromId)`, pair-keyed through `data/friendship`, unique per pair, cascading on User delete, with no status
**Then** `FriendRequest` is a Node scoped by `visibleFriendRequests` (parties only), `User.pendingRequest` is added, and `fields.ts` covers each field
**And** the AD-17 tests are written first: `node(id)` on a request from a third User, ID guessing, no session, and the payload as the recipient.

**Given** a non-Friend's Profile
**When** I tap "Send friend request" (primary)
**Then** it becomes "Cancel request" (outline) at once, optimistically and with no success toast, and `sendFriendRequest` locks both User rows in pair order inside `data.tx`.

**Given** a pending request I sent
**When** I tap "Cancel request"
**Then** `cancelFriendRequest` deletes the row, the button reverts to "Send friend request", and the request disappears for the recipient on their next load.

**Given** the recipient has already sent me a request
**When** I send one to them
**Then** the same transaction accepts theirs and creates the Friendship (DB test).

**Given** I send to myself, to a Friend, or to a pair that already has a pending request
**When** the mutation runs
**Then** it returns a `UserError`, and a unique-violation race retries once.

**Given** a failure
**When** the mutation errors
**Then** the button reverts and E7 "Oops, that request got stuck. Try again?" shows.

### Story 4.4: Friends page with requests and the nav badge

As a User,
I want one page showing requests to me, requests I sent, and my Friends,
So that I can keep track of who's who (FR-9, FR-10, AD-5, UX-DR4, UX-DR33).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `Viewer.friends`, `Viewer.incomingFriendRequests`, `Viewer.sentFriendRequests` (connection keys `Viewer_friends`, `Viewer_incomingFriendRequests`, `Viewer_sentFriendRequests`) and `Viewer.incomingFriendRequestCount`
**Then** each has the `VIEWER` audience, each list is ordered `username asc, id desc` on the server, and DB tests show each returns only the viewer's own rows.

**Given** the Friends page (top-bar "Friends" nav link, `users` icon)
**When** it loads
**Then** it shows the headed sections Requests, Sent and Friends, in that order, as card stacks. Empty sections are hidden, and when all three are empty M5 "No friends yet. They'll show up here." shows.

**Given** the Sent section
**When** I tap Cancel (outline) on a request
**Then** it is cancelled optimistically, as in Story 4.3, with no confirmation.

**Given** I have pending incoming requests
**When** any page renders
**Then** the Friends nav link shows the gold on-top-bar badge with the count, right after the icon, and its accessible name is "Friends, N friend request(s)"
**And** every mutation payload that changes the count returns `viewer { incomingFriendRequestCount }`.

### Story 4.5: Accept or decline a Friend request

As a User,
I want to accept or decline each request,
So that I choose who my Friends are (FR-11, UX-DR33).

**Acceptance Criteria:**

**Given** an incoming request on the Friends page, or the incoming-request Profile variant
**When** I tap Accept (primary)
**Then** `acceptFriendRequest` deletes the request and creates the Friendship in one `data.tx` with both User rows locked in pair order, the person moves into Friends optimistically, the badge clears if none remain, and the S11 toast "You and {name} are friends now! 🙌" shows.

**Given** an incoming request
**When** I tap Decline (outline), with no confirmation
**Then** the request is deleted with no notice to the sender, the S12 toast "Request declined." shows, and the sender's views show no request on their next load.

**Given** we are now Friends
**When** either of us opens the other's Profile
**Then** the Friend variant shows the display username and a header ⋮. Its "Remove friend" option arrives in Story 4.10. M6 shows while there are no accessible Lists.

**Given** a third User, or a request that doesn't exist
**When** they call accept or decline
**Then** they get `NOT_FOUND`.

**Given** a failure
**When** the mutation errors
**Then** the UI reverts and E7 shows.

### Story 4.6: Share a List with Friends (shared-open)

As an Owner,
I want to share a List with chosen Friends so they see everything on it,
So that we can collect things together (FR-18, AD-3, AD-6, UX-DR27).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `List.access: [User!]` (`OWNER` audience) and extends `updateListSettings` with `visibility` and `accessUserIds`
**Then** the `access` audience test shows non-Owners get `null`.

**Given** the List settings modal
**When** I open it
**Then** below Name it shows Visibility as a `Radio.Group` offering Private ("Only you can see it.") and Shared-open ("People you add see everything."), and for Shared-open an access MultiSelect of my Friends in `username asc` order
**And** with no Friends, the access field is disabled with "No friends to share with yet" and a link to Friends.

**Given** I save Shared-open with Friends chosen
**When** `updateListSettings` runs
**Then** in one `data.tx` holding the List row lock, each access insert re-checks that the User is a Friend and that `visibility != PRIVATE`. The save applies optimistically, the Visibility icon changes to `users-three` ("Shared: friends see all items"), and S9 shows.

**Given** I switch a shared List to Private
**When** I select Private before saving
**Then** the inline warning "Heads up: saving as Private clears the access list. {names} will lose access." shows, and saving deletes every `ListAccess` row and nulls any affected User's `lastAddedListId` in the same transaction (AD-6).

**Given** a request with `PRIVATE` and a non-empty access list
**When** it runs
**Then** it returns `UserError { code: PRIVATE_HAS_NO_ACCESS }`
**And** `SHARED_LIMITED` returns a `UserError` until Epic 7 enables it.

**Given** the **access standing suite** (DB tier)
**When** a concurrent set-private and add-access run
**Then** no private List ever has access rows.

**Given** a non-Friend user ID in `accessUserIds`
**When** the save runs
**Then** it is rejected and nothing is written.

### Story 4.7: Contributors see a shared-open List

As a Friend on an access list,
I want the shared List in my lists index and on its own page, without Owner-only details,
So that I can follow what's on my Friend's List (FR-17, FR-19, FR-12, AD-2, AD-3, AD-5, UX-DR17).

**Acceptance Criteria:**

**Given** `policy/visibleItems`
**When** the viewer isn't the Owner
**Then** for `SHARED_OPEN` it returns all Items on the List (archived Items are excluded once Epic 6 adds them), and for any other value it returns none
**And** DB tests cover the Owner, an access-listed Friend, a Friend not on the list, and a stranger.

**Given** a shared-open List I'm on the access list of
**When** I open my lists index
**Then** its row shows the name and "By {Owner}" only: no badge, Visibility icon or ⋮, and no reserved space
**And** the **lists-index standing test** for a shared-open Contributor shows its place follows the newest Item I can see.

**Given** I open that List
**When** it loads
**Then** the header shows the name and "By {Owner}", with no Visibility icon and no List ⋮, and Item cards show every author's "Added by {name}"
**And** with no Items, M3 "Nothing from you here yet. Send {Owner} something fun!" shows. Its CTA is wired in Story 4.8.

**Given** the AD-17 audience cases
**When** a Contributor reads the List and its Items
**Then** `visibility` and `access` are `null`, and `viewerIsOwner` is false.

**Given** the Owner's Profile
**When** I open it as their Friend with access
**Then** its List-card stack shows the shared List.

**Given** a List I'm on the access list of but whose Owner is no longer my Friend (a stale row)
**When** I request it by URL, `node(id)` or the lists index
**Then** it is absent and the URL gives the shared 404 (the FR-12 backstop through `visibleLists`).

### Story 4.8: Contributors add Items to a shared List

As a Friend on an access list,
I want to send Items to my Friend's shared List,
So that SociaList replaces texting them links (FR-20, FR-32, AD-2).

**Acceptance Criteria:**

**Given** `addableLists`
**When** I open Add Item
**Then** shared Lists I can access appear in List(s), in lists-index order, and opening Add Item on that List's page pre-selects it
**And** the M3 CTA "Add an item" opens Add Item with that List pre-selected.

**Given** I add an Item to a List I don't own
**When** it saves
**Then** `canAddToList` passes under the List lock, the S1 toast "Sent to {Owner} 🎁" shows, and the Owner sees the Item with me as author on their next load (NFR-11).

**Given** a multi-List add that includes my own List and a shared one
**When** it saves
**Then** S3 shows and both copies exist.

**Given** a List I lost access to between opening the modal and submitting
**When** I submit
**Then** `createItems` returns `NOT_FOUND`, no copy is created anywhere, and E5 shows with my input kept.

**Given** the AD-17 Contributor-payload case for `createItems`
**When** it runs
**Then** the payload exposes no `OWNER` field.

### Story 4.9: Contributors manage their own Items on a shared List

As a Friend on an access list,
I want to edit and delete the Items I added, but not anyone else's,
So that I can fix my own mistakes without touching others' work (FR-24, FR-25, AD-2, AD-3, UX-DR13).

**Acceptance Criteria:**

**Given** a shared List
**When** I view an Item I authored
**Then** its Item ⋮ offers Edit · Delete, from `viewerCanEdit` and `viewerCanDelete`.

**Given** an Item another User authored
**When** I view it as a Contributor
**Then** it has no ⋮, and the content column fills the width.

**Given** the Owner viewing a Contributor's Item
**When** the Item ⋮ renders
**Then** it offers Delete but not Edit (FR-24), and `updateItem` from the Owner returns `NOT_FOUND`.

**Given** the AD-17 Contributor-payload cases
**When** they run for `updateItem`, `deleteItem` and `updateListSettings`
**Then** a Contributor's payloads expose no `OWNER` field, editing or deleting another User's Item gives `NOT_FOUND`, and `updateListSettings` from a Contributor gives `NOT_FOUND`.

### Story 4.10: Remove a Friend

As a User,
I want to remove a Friend,
So that we stop sharing Lists with each other (FR-12, AD-6, UX-DR14).

**Acceptance Criteria:**

**Given** a Friend's Profile header ⋮, or their Friends-row ⋮
**When** I choose "Remove friend" (last, in danger colour)
**Then** a dialog asks "Remove {name} as a friend?" with the body "You and {name} will lose access to each other's lists. Items you've already added stay on their lists. This can't be undone.", Cancel focused, and a "Remove friend" danger button.

**Given** I confirm
**When** `removeFriend` runs
**Then** one `data.tx` deletes the Friendship and both Users' `ListAccess` rows on each other's Lists, nulls each User's `lastAddedListId` where it pointed at an affected List, and returns `removedListIds` (the ex-Friend's Lists that were visible to me before)
**And** those Lists leave my lists index and the ex-Friend's Profile at once, and S13 "{name} is no longer your friend." shows.

**Given** Items either of us added to the other's Lists
**When** the Friendship ends
**Then** they stay on their Lists (DB test).

**Given** a failure
**When** the mutation errors
**Then** the Friend reappears and E8 shows.

## Epic 5: Account self-management and Admin oversight

A User changes their own username, password and email. The Admin sees every User with live stats, resets a forgotten password, and deletes a User with the FR-13 consequences. **End of the Core tier.**

### Story 5.1: Account page and email change

As a User,
I want an Account page where I can change my email,
So that my contact details stay current without needing my password (FR-5, NFR-2, NFR-8, AD-3, AD-11, UX-DR34).

**Acceptance Criteria:**

**Given** the avatar menu
**When** I choose "Account"
**Then** `/account` shows my username, email and password sections. Each setting saves on its own.

**Given** `Viewer.email`
**When** anyone other than me (or the Admin, through `AdminUserRow.email` in Story 5.4) reads data about me
**Then** no type exposes my email. The AD-17 audience tests cover `User` from a Friend's and a stranger's session.

**Given** I enter a new email
**When** I save
**Then** `changeEmail` (`updateEmailWithoutVerification: true`) runs from a GraphQL service mutation, with no current password required, after our uniqueness check. The email is trimmed and lowercased, the button shows loading until the server confirms, and the S14 toast "Saved! Looking sharp 😼" shows.

**Given** an email already in use
**When** I save
**Then** the inline error under Email comes from the server's `EMAIL_TAKEN` (the accepted NFR-2 exception), and nothing changes.

**Given** a failure
**When** the save errors
**Then** E6 "Hmm, that didn't save. Try again?" shows and my input is kept.

### Story 5.2: Change my password

As a User,
I want to change my password by confirming the current one,
So that I control my own credentials (FR-5, NFR-4, AD-11).

**Acceptance Criteria:**

**Given** the password section
**When** I enter my current password and a new one of at least 10 characters (with the hint shown before typing) and save
**Then** the service first calls `auth/verifyPassword(userId, pw)`, then changes the password with `revokeOtherSessions: true`. The button shows loading, and the S16 toast "Password changed. Locked up tight 🔐" shows
**And** my other sessions are signed out (DB test), and this one stays signed in.

**Given** a wrong current password
**When** I save
**Then** an inline error shows under Current password, and nothing changes.

**Given** repeated `verifyPassword` failures from one viewer and IP
**When** the limit trips
**Then** further attempts are throttled (AD-11)
**And** the attempt count and window are recorded as numbers in the story and asserted by the throttle test.

**Given** the logs
**When** a password change runs
**Then** neither password appears in any log line (NFR-4).

### Story 5.3: Change my username

As a User,
I want to change my username,
So that it reflects who I am, knowing my old profile link will stop working (FR-5, AD-11).

**Acceptance Criteria:**

**Given** the username section
**When** it renders
**Then** it shows the pattern hint before typing and a warning that the old profile URL will stop working.

**Given** I enter a valid new username and my current password
**When** I save
**Then** `verifyPassword` runs first, then one call writes `username = lower(input)` and `displayUsername = input`. The button shows loading, and the S15 toast "Hello again, {username} 😎" shows.

**Given** the new username is taken, ignoring case
**When** I save
**Then** an inline error shows under Username, and nothing changes.

**Given** my username changed
**When** anyone opens my old Profile URL
**Then** they get the shared 404, and the new URL works.

**Given** a wrong current password, or an invalid pattern
**When** I save
**Then** the matching inline error shows, and the server re-validates with the shared rule.

### Story 5.4: Admin sees every User with live stats

As the Admin,
I want a list of every User with their activity,
So that I can tell whether friends are actually using SociaList (FR-6, AD-3, AD-5, AD-9, AD-12).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `AdminQueries.users: [AdminUserRow!]!` with `{ user, email, itemsTotal, items30d, listsOwned, viewerCanDelete }`
**Then** `fields.ts` gives every `AdminUserRow` field the `ADMIN` audience, rows come only from `data/system/admin` after `policy.isAdmin(viewer)`, and they are ordered `username asc, id desc`
**And** the AD-17 tests show non-Admins and no session can't reach any row.

**Given** the Admin page
**When** it loads
**Then** a "Users" section appears below "Invite links" as a card stack, one card per User, with no table. Each card shows the username (a Profile link), email, Items created in total, Items created in the last 30 days, Lists owned, and a ⋮.

**Given** Items or Lists are deleted
**When** the Admin page next loads
**Then** the counts reflect only rows that still exist, counted live (DB test).

**Given** the Admin's own row
**When** it renders
**Then** `viewerCanDelete` is false.

### Story 5.5: Admin resets a User's password

As the Admin,
I want to reset a friend's forgotten password,
So that they can get back in without email (FR-6, NFR-4, AD-12).

**Acceptance Criteria:**

**Given** a User's ⋮ on the Admin page
**When** I choose "Reset password" and confirm
**Then** `resetUserPassword` generates a CSPRNG password, sets it through `auth.api.setUserPassword`, revokes all that User's sessions, and returns the password once. The confirm button shows loading
**And** the dialog shows the new password with Copy (the S19 toast) and a note that it won't be shown again. There is no success toast (S21).

**Given** the reset
**When** the logs and later queries are inspected
**Then** the password appears in no log line and in no later response (NFR-4).

**Given** the User's existing sessions
**When** they next make a request
**Then** they get `UNAUTHENTICATED` and land on Sign in.

**Given** a non-Admin
**When** they call `resetUserPassword`
**Then** they get `NOT_FOUND`.

**Given** a failure
**When** the reset errors
**Then** the button stops loading, E9 shows, and nothing changes.

### Story 5.6: Admin deletes a User

As the Admin,
I want to delete a User's account,
So that someone who leaves the group is fully removed (FR-13, AD-7, AD-12, UX-DR14).

**Acceptance Criteria:**

**Given** a non-Admin User's ⋮ on the Admin page
**When** I choose "Delete user"
**Then** the delete dialog states the FR-13 consequences (their Lists and all their Items go; Items they added to others' Lists stay as "deleted user"; their Friendships and requests go) and "This can't be undone.", with Cancel focused and a "Delete user" danger button.

**Given** I confirm
**When** `deleteUser` runs
**Then** their Lists (with Items and `ListAccess`), Friendships, Friend requests, access rows, sessions and created Invites cascade, `invitedById` on Users they invited becomes null, and their Items on others' Lists remain with `authorId` null, rendered as plain "deleted user" (DB test)
**And** the card is removed optimistically, and S22 "User deleted." shows. On failure it returns with E8.

**Given** a User with `role = 'admin'`
**When** `deleteUser` targets them
**Then** it is refused, and their row never offers Delete.

**Given** any non-Admin
**When** they call `deleteUser`, on themselves or anyone else
**Then** they get `NOT_FOUND`. There is no self-delete path anywhere.

## Epic 6: Owner Item states: Read, Done, Archived  *(Cut-3)*

The Owner sees what's new, ticks Items Done, and archives Items with Undo, then finds them on the Archived items page. Contributors never receive any Read signal and never see Archived Items. If this epic is cut, Items keep the Epic 2 ordering and nothing else depends on it.

### Story 6.1: Read status stored and visible only to the Owner

As an Owner,
I want each Item to know whether I've read it, without anyone else being able to tell,
So that "what's new" is private to me (FR-26, NFR-8, AD-3, AD-4, AD-5).

**Acceptance Criteria:**

**Given** the migration
**When** it adds `Item.isRead`
**Then** new Items start `isRead = true` only when the author is the List's Owner, and false otherwise (AD-4)
**And** existing Items are backfilled as read, so the Owner isn't flooded with old Items.

**Given** the SDL
**When** this story adds `Item.isRead: Boolean` (`OWNER` audience) and `Item.viewerCanSetState`
**Then** the AD-17 tests are written first: `isRead` is `null` for a Contributor, a stranger gets `node(id)` = `null`, and the Contributor payloads for `createItems` and `updateItem` carry `isRead: null`
**And** "Owner" is decided only by `viewer.id === list.ownerId` loaded in the same query. Authorship never grants it.

**Given** the List page
**When** the Owner loads it
**Then** the server orders `isRead asc, createdAt desc, id desc`. Contributors still get `createdAt desc, id desc`, and a DB test shows a Contributor's order and payload are byte-identical whatever the Read state.

**Given** an edit to an Item's title or link
**When** it saves
**Then** `isRead` is unchanged (FR-26).

**Given** the client
**When** it renders any Read-dependent UI
**Then** it gates on `isRead === false`, never on falsiness, and a Contributor's optimistic responses never write `isRead`.

### Story 6.2: The unread dot and mark read/unread

As an Owner,
I want new Items to stand out and to mark them read or unread,
So that I can keep track of what I've looked at (FR-26, FR-28, AD-10, UX-DR19, UX-DR21).

**Acceptance Criteria:**

**Given** an Unread Item, seen by the Owner
**When** its card renders
**Then** it shows the unread wash, left stripe and border, the gold dot, and a visually hidden "Unread" label
**And** on a link Item the dot is a separate "Mark read" button with the dot hit area, and on a text-only Item the whole dot-and-title line is one "Mark read" button.

**Given** I tap the dot, or the text-only title line
**When** `setItemRead(true)` runs optimistically
**Then** the mark-Read motion plays (dot pops, wash and stripe fade, title slides left, about 400ms), with no success toast, and the card stays in place until the next load.

**Given** Item ⋮ as the Owner
**When** it opens
**Then** it offers "Mark read" on Unread Items or "Mark unread" on Read ones, first in the menu order. Mark unread plays the reverse motion.

**Given** `setItemRead`
**When** a non-Owner calls it
**Then** `canSetItemState` fails and the result is `NOT_FOUND`.

**Given** a failure
**When** the mutation errors
**Then** the card reverts instantly and E1 "Oops, couldn't change that. Try again?" shows.

**Given** a Contributor's view of the same Item
**When** it renders
**Then** there is no dot, wash, stripe, label or menu entry.

### Story 6.3: Following a link marks it read

As an Owner,
I want opening an Item's link to count as reading it,
So that I don't have to tick things I've already looked at (FR-26, AD-4, UX-DR21).

**Acceptance Criteria:**

**Given** an Unread link Item, seen by the Owner
**When** I click the title, the URL line or (later) the preview, or middle-click (`auxclick` with `button === 1`)
**Then** an optimistic `setItemRead(true)` fires and the link opens normally in a new tab. There is no redirect endpoint.

**Given** the new tab took focus
**When** the SociaList tab becomes visible again (`visibilitychange`)
**Then** the mark-Read motion plays then, not before.

**Given** the SociaList tab is still visible about 300ms after the click (Ctrl/Cmd-click, middle-click, background-tab open)
**When** the timer fires
**Then** the motion plays at once.

**Given** the server later fails
**When** the error arrives
**Then** the card reverts and E1 shows.

**Given** "Open in new tab" from the context menu, or a Contributor following a link
**When** it happens
**Then** nothing is marked read.

### Story 6.4: Unread counts on the lists index

As an Owner,
I want my lists index to show which Lists have new Items,
So that I know where to look first (FR-17, FR-26, FR-29, AD-2, AD-5, UX-DR17).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `List.unreadCount: Int` (`OWNER` audience) computed as `count(unreadItems)`
**Then** a Contributor gets `null`, and the AD-17 audience test proves it.

**Given** an owned List with Unread Items
**When** the lists index loads
**Then** its name uses the bold unread style, and the gold badge shows the count with the accessible name "{n} unread" (bordeaux ring in light mode, none in dark)
**And** the badge refreshes on load, not live.

**Given** a List I contribute to
**When** it renders on my lists index
**Then** there is no bold name, badge or Read-based ordering, and the Contributor lists-index test still passes unchanged.

### Story 6.5: Tick an Item Done

As an Owner,
I want to tick Items off when I've done them,
So that my List shows what's handled, and my Friends can see it too (FR-26, FR-27, AD-4, AD-5, UX-DR20).

**Acceptance Criteria:**

**Given** the migration and SDL
**When** this story adds `Item.isDone` (stored, `PARENT` audience) and `setItemDone`
**Then** `isDone = true` also sets `isRead = true` in the same write, and `isDone = false` leaves Read alone (DB tests)
**And** edits never change `isDone`.

**Given** the List page
**When** it loads
**Then** the Owner's order is `isRead asc, isDone asc, createdAt desc, id desc`, and everyone else's is `isDone asc, createdAt desc, id desc`.

**Given** the Owner
**When** I tick the Mantine Checkbox labelled "Done: {title}"
**Then** the tick and the particle flourish (about 10 CSS spans, ≤800ms, unmounted on a timer) play at once, the title takes the struck, dimmed Done style, an Unread Item's mark-Read motion plays alongside, and the optimistic update writes `isRead: true` too. There is no success toast.

**Given** a Contributor
**When** an Item renders
**Then** the same box and tick show as a non-focusable `aria-hidden` span with visually hidden "Done" / "Not done" text, and no hover, press or flourish
**And** `setItemDone` from a Contributor returns `NOT_FOUND`.

**Given** un-ticking
**When** the Owner clears Done
**Then** the change is instant, with no motion.

**Given** a failure
**When** the mutation errors
**Then** the card reverts and E2 "Oops, couldn't tick that off. Try again?" shows.

### Story 6.6: Archive an Item, with Undo

As an Owner,
I want to tuck finished Items out of the way, with a quick undo,
So that my List shows only what still matters (FR-28, FR-29, AD-2, AD-4, AD-10, UX-DR22).

**Acceptance Criteria:**

**Given** the migration
**When** it adds nullable `Item.archivedAt`
**Then** `listPageItems` excludes archived Items, `visibleItems` gives non-Owners only unarchived Items, and archiving touches neither `isRead` nor `isDone` (DB tests).

**Given** Item ⋮ as the Owner
**When** I choose "Archive" (after Mark read/unread in the menu order)
**Then** `archiveItem` runs optimistically under `canSetItemState`, the card exits by collapsing its height and gap (about 300ms, a `grid-template-rows` wrapper with `overflow: hidden` only while `data-motion` is set, unmounted on a timer), and the S5 toast "Tucked away 📦" shows with Undo. The edge's neighbour is recorded.

**Given** I tap Undo
**When** `unarchiveItem` runs
**Then** the card slides back into its old spot (about 400ms), inserted after its recorded neighbour, then before the next one, then prepended. `createdAt` is never re-stamped.

**Given** a failure on Archive or Undo
**When** the error arrives
**Then** the UI reverts instantly and E4 "Oops, couldn't move that. Try again?" shows.

**Given** `archiveItem` or `unarchiveItem`
**When** a non-Owner calls it
**Then** the result is `NOT_FOUND`.

**Given** reduced motion
**When** a card is archived
**Then** it disappears at once, and nothing is left half-shown.

### Story 6.7: Archived Items count, order and lock correctly

As an Owner and as a Contributor,
I want archived Items to behave consistently everywhere,
So that archiving never leaks to Contributors, never loses unread Items, and can't be edited around (FR-17, FR-24, FR-25, FR-29, AD-2, AD-5).

**Acceptance Criteria:**

**Given** the lists index
**When** the newest Item on a List is archived
**Then** the Owner's order still uses it (archived included), and a shared-open Contributor's order uses the newest unarchived Item. The **lists-index standing tests** are updated for both.

**Given** an Unread archived Item
**When** the lists index loads
**Then** it still counts toward the Owner's unread badge (FR-29).

**Given** an archived Item
**When** anyone tries to edit it, including an Owner who is the author
**Then** `canEditItem` fails with `NOT_FOUND`, and `viewerCanEdit` is false (FR-24).

**Given** an archived Item authored by a Contributor
**When** that Contributor requests it by `node(id)` or calls `deleteItem`
**Then** both return `NOT_FOUND` (FR-25, FR-29), while the Owner can still delete it. The AD-17 tests cover each case.

### Story 6.8: Archived items page

As an Owner,
I want a page with a List's archived Items,
So that I can find them again and bring them back (FR-28, FR-29, NFR-2, AD-2, AD-3, UX-DR11).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `List.archivedItems(first)` (connection key `ArchivedItems_items`, `OWNER` audience) over the `archivedItems` scope
**Then** it is `null` for anyone but the Owner, and the AD-17 audience test proves it.

**Given** the List ⋮ as the Owner
**When** I choose "Archived items" (first in the menu)
**Then** the Archived items page shows the back link "← {List name}" above the title "Archived items", and the archived Items with their Read and Done styling in the Owner order. With none, M4 "Nothing tucked away yet." shows.

**Given** Item ⋮ on this page
**When** it opens
**Then** it offers Mark read/unread · Unarchive · Delete, and never Edit.

**Given** I choose "Unarchive"
**When** it runs optimistically
**Then** the card leaves this page with the collapse motion, the S6 toast "Back on the list 🐒" shows, and the Item is back on the List on its next load. On failure, E4 shows.

**Given** a non-Owner, or a List that doesn't exist
**When** they open its Archived items URL
**Then** they get the shared 404, byte-identical either way.

## Epic 7: Shared-limited Lists  *(Cut-2)*

An Owner can choose shared-limited, so each Friend on the access list sees and orders only their own Items. If this epic is cut, the server keeps rejecting `SHARED_LIMITED` (Story 4.6) and nothing else changes.

### Story 7.1: Shared-limited visibility on the server

As an Owner,
I want a List where each Friend I add sees only the Items they added,
So that I can collect private submissions, like gift ideas (FR-18, FR-19, AD-2, AD-5, AD-6).

**Acceptance Criteria:**

**Given** `policy/visibleItems`
**When** the viewer isn't the Owner and the List is `SHARED_LIMITED`
**Then** it returns only the viewer's own unarchived Items, and DB tests cover the Owner, two Contributors with Items each, a Friend not on the list, and a stranger.

**Given** `updateListSettings` with `SHARED_LIMITED`
**When** it runs
**Then** it is accepted (replacing Story 4.6's `UserError`), with the same lock, the same Friend checks and the same `PRIVATE_HAS_NO_ACCESS` rules.

**Given** a List switched between `SHARED_OPEN` and `SHARED_LIMITED`
**When** the save applies
**Then** the access list is kept (DB test), and each Contributor's view changes at once.

**Given** the **lists-index standing test** for a shared-limited Contributor
**When** it runs
**Then** the List's place follows that Contributor's own newest unarchived Item, else `List.createdAt`, and never another User's activity.

**Given** a shared-limited Contributor
**When** they request another Contributor's Item by `node(id)`, or edit or delete it
**Then** every call returns `NOT_FOUND`. The AD-17 tests include this.

### Story 7.2: Choose shared-limited in List settings

As an Owner,
I want shared-limited as a Visibility option,
So that I can pick it as easily as the others (FR-18, FR-19, UX-DR25, UX-DR27).

**Acceptance Criteria:**

**Given** the List settings modal
**When** it opens
**Then** the Visibility radio group lists Private, Shared-limited ("People you add see only their own items.") and Shared-open, with the access MultiSelect shown for both shared levels.

**Given** a shared-limited List
**When** its Owner sees the lists index or the List header
**Then** the Visibility icon is `mailbox`, with the tooltip and accessible name "Shared: friends see only their own items".

**Given** a shared-limited Contributor
**When** they open the List
**Then** they see only their own Items, and with none, M3 "Nothing from you here yet. Send {Owner} something fun!" shows.

**Given** a Playwright or network-stubbed flow
**When** an Owner switches shared-open → shared-limited → Private
**Then** the access list persists for the first switch, and the Private warning names the Friends who will lose access before the second.

## Epic 8: Link previews and title autofill  *(Cut-2)*

`http(s)` Items show a stored title and image preview that SociaList fetched once and serves itself, and an empty Title fills in from the link. The browser never contacts the linked site. Everything outbound goes through the `safeFetch` from Story 1.15.

### Story 8.1: Fetch and store link previews

As a User,
I want SociaList to look up a link's title and image once, safely, when I add it,
So that previews are ready without my browser ever touching the linked site (FR-22, FR-24, NFR-7, AD-8, AD-14).

**Acceptance Criteria:**

**Given** the migration
**When** it adds `LinkPreview` (unique `urlHash`, `title`, `imagePath`, `status`, `lastUsedAt`, `fetchedAt`) and an indexed `Item.linkUrlHash`
**Then** Items join previews on `linkUrlHash = urlHash` at read time, with no foreign key, no cascade and no backfill
**And** `normalizeUrl` and `previewKey(url) = sha256hex(normalizeUrl(url))` come from `packages/shared`, with DB-free tests.

**Given** `previews/ensurePreview(url)`
**When** it runs for an `http(s)` URL
**Then** it is the only writer: it upserts on `urlHash`, sets `lastUsedAt`, allows a single fetch per hash with at most 2 fetches running at once, and fetches only through `safeFetch`.

**Given** a fetched page
**When** it is parsed
**Then** `metascraper([title(), image()])` runs in its single allowed file with the final URL, and the lint ban from Story 1.1 still passes.

**Given** fetch outcomes
**When** the page has no metadata, or the fetch hits a timeout or 5xx
**Then** the row is stored as "no preview" or `TRANSIENT` respectively, and nothing retries inline.

**Given** `createItems` or `updateItem` with an `http(s)` link
**When** it commits
**Then** it sets `Item.linkUrlHash = previewKey(link)` in the same write and calls `ensurePreview` in the background without waiting, and `mailto:`, `tel:` and text-only Items never trigger a fetch.

**Given** `updateItem` changes or removes an Item's link
**When** it commits
**Then** `linkUrlHash` is replaced with the new link's key, or cleared when the new link isn't `http(s)` or is removed, and the old `LinkPreview` row is left untouched for the sweep (Story 8.7)
**And** an edit that changes only the title doesn't touch `linkUrlHash` or trigger a fetch (DB tests, FR-24).

**Given** two Items with the same normalized URL
**When** both are created
**Then** exactly one fetch happens (DB test).

**Given** `ensurePreview`
**When** it is wired
**Then** it takes its fetcher as a parameter: production wiring always passes `safeFetch`, and pipeline tests inject a stub fetcher with recorded pages and images
**And** no configuration value relaxes `safeFetch`'s address rules, for tests or anything else (TEA TC-3, R-007).

### Story 8.2: Re-encode and store preview images

As the deployer,
I want preview images shrunk to small WebP files written safely to the media volume,
So that previews stay cheap on a 1.5 GB box and never serve the original bytes (FR-22, NFR-10, AD-14).

**Acceptance Criteria:**

**Given** a page with an image URL
**When** `ensurePreview` fetches it through `safeFetch` (`image/*` only)
**Then** `sharp` (`concurrency(1)`, cache off) re-encodes it to WebP with the longest edge at most 800px and the file at most 200 KB, and writes it atomically to `MEDIA_DIR/<previewId>.webp` through `media/`.

**Given** an image that is too large, malformed or not an image
**When** it is processed
**Then** the preview keeps its title with no image, and no partial file remains.

**Given** a burst of preview fetches with images
**When** RSS is measured as in Story 1.16
**Then** peak memory stays inside the recorded NFR-10 budget, and the figure is added to the ops notes.

### Story 8.3: Serve preview images only to people who can see them

As a User,
I want preview images to load from SociaList itself, and only for Items I can see,
So that previews can't be used to probe what others have saved (FR-22, NFR-1, NFR-2, NFR-8, AD-14).

**Acceptance Criteria:**

**Given** `GET /media/<previewId>.webp`
**When** the session resolves (refreshed `Set-Cookie` forwarded)
**Then** `services/media.authorizePreviewImage(viewer, previewId)` allows the image only if the viewer can see an `itemById` row using that preview, or if `resolveLinkPreview` returned it to this session within the last hour (Story 8.6 adds that grant).

**Given** an allowed image
**When** it is served
**Then** the headers are `Content-Type: image/webp`, `nosniff`, `Cache-Control: private, no-cache` and an `ETag`.

**Given** a denied, missing or malformed preview ID, or no session
**When** it is requested
**Then** the response is the identical 404 (DB-tier media authorization tests cover a stranger, a former Contributor after unfriending, an archived Item's preview for a Contributor (if Epic 6 shipped), and ID guessing).

### Story 8.4: Expose previews through the API

As a User,
I want each link Item to carry its stored preview, with nothing that could reveal anything about other people's links,
So that clients can show previews safely (FR-22, FR-24, NFR-1, NFR-8, AD-3, AD-14).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `Item.linkPreview: LinkPreview` (nullable) with only `{ title, imageUrl }`
**Then** it exposes no ID, time, status or reference count, and `fields.ts` covers each field
**And** the AD-17 tests are written first: a stranger's `node(id)`, nested `List.items`, a Contributor reading previews only for Items they can see (including the shared-limited case if Epic 7 shipped), and no session.

**Given** an Item whose preview has no metadata, is `TRANSIENT`, or isn't fetched yet
**When** it is read
**Then** `linkPreview` is `null`.

**Given** a preview with an image
**When** `imageUrl` is resolved
**Then** only the server builds it, as a same-origin `/media/<previewId>.webp` path, and `/media` authorizes it per Story 8.3.

**Given** the author changes an Item's link
**When** the `updateItem` payload re-reads the Item, and on every later read
**Then** `linkPreview` is never the old link's preview: it is `null` until the new preview is stored, then the new one. A link removed or changed to `mailto:`/`tel:` stays `null` (DB test, FR-24).

**Given** two Items on different Lists sharing one preview
**When** a viewer who can see only one of them reads it
**Then** they get the preview for that Item, and nothing about the other (DB test).

### Story 8.5: Preview panel on Item cards

As a User,
I want link Items to show the page's title and image,
So that I can tell what a link is before opening it (FR-22, FR-24, NFR-6, UX-DR24).

**Acceptance Criteria:**

**Given** an `http(s)` Item with `linkPreview`
**When** its card renders
**Then** the preview panel sits under the URL line: a thumbnail (76×50 on phone, 104×64 on desktop, 4px radius), the preview title clamped at 2 lines as inert text, and the domain in meta
**And** a preview with no image shows the `image` icon placeholder.

**Given** `linkPreview` is `null`
**When** the card renders
**Then** it shows a plain link with its title, no panel and no error.

**Given** I click the preview
**When** it opens
**Then** it follows the link in a new tab like the title and URL line do, and for the Owner it marks Read if Epic 6 shipped.

**Given** the author edits the link
**When** the edit saves
**Then** the card drops the old preview, and the new link's preview shows on a later load (FR-24).

**Given** a Playwright check
**When** a List with previews loads
**Then** no request leaves the SociaList origin, and viewing a List never triggers a fetch.

### Story 8.6: Autofill the title from a link

As a User,
I want the Title to fill itself when I paste a link,
So that adding takes a paste and a tap (FR-23, AD-10, AD-11, AD-14, UX-DR26).

**Acceptance Criteria:**

**Given** the SDL
**When** this story adds `resolveLinkPreview(input: { url }): { title, imageUrl }`
**Then** it never returns an error. It returns `null` for failures, and whether the result was cached, fetched, failed or rate-limited, it doesn't answer before 1s from the start of the request
**And** it is rate-limited per viewer and IP, with the request count and window recorded as numbers in the story and asserted by a test, and a returned `imageUrl` grants this session access to that image for one hour (Story 8.3)
**And** the 1s floor is a parameter of the service (default 1000 ms), so DB-free tests can shorten it, and one test asserts the real 1s floor (TEA TC-6).

**Given** the Add Item modal with an empty Title
**When** I enter an `http(s)` link and leave the field
**Then** the preview loads directly under Link, the Title field shows a loading indicator, and the title fills in when found, still editable.

**Given** no title is found
**When** the lookup finishes
**Then** Title stays empty and required, with no error.

**Given** a Title I already typed
**When** the preview returns
**Then** my Title is not overwritten.

**Given** `resolveLinkPreview`
**When** it runs
**Then** it is neither optimistic nor toasted.

### Story 8.7: Sweep unused previews

As the deployer,
I want unused previews and their files cleaned up on their own,
So that the media volume doesn't grow forever (FR-22, NFR-10, AD-7, AD-14).

**Acceptance Criteria:**

**Given** the app starts, and then every day
**When** the sweep runs
**Then** one statement deletes `LinkPreview` rows whose `lastUsedAt` is older than 24 hours and that no Item references, unlinks their files after commit, then removes orphan files in `MEDIA_DIR`.

**Given** a `TRANSIENT` preview older than 24 hours that an Item still references
**When** the sweep runs
**Then** it retries the fetch once, and nothing else ever re-fetches a preview.

**Given** a deleted Item or List
**When** its preview is no longer referenced
**Then** the next sweep after 24 hours removes the row and file (DB test with a controlled clock).

## Epic 9: Android share target  *(Cut-2)*

On Android Chrome, sharing from any app opens the filled-in Add Item modal, signing in first if needed. Other platforms keep using Add Item as usual (UJ-1, UJ-2).

### Story 9.1: Parse shared content

As a User sharing from another app,
I want SociaList to pull out the link and title correctly whatever the app sends,
So that the form is filled in right the first time (FR-35, AD-8).

**Acceptance Criteria:**

**Given** `parseShare({ title, text, url })` in `packages/shared`
**When** `url` contains an `http(s)` URL
**Then** Link is the first `http(s)` URL in `url`, and when the shared `title` is empty, `text` (trimmed) becomes the Title.

**Given** `url` has no `http(s)` URL
**When** `text` contains one
**Then** Link is the first `http(s)` URL in `text`, and the leftover text (with that URL removed and whitespace trimmed) becomes the Title when the shared `title` is empty.

**Given** no `http(s)` URL anywhere
**When** it parses
**Then** Link stays empty and the text becomes the Title (or the shared `title`, when present).

**Given** a shared `title`
**When** it is non-empty
**Then** it is the Title, and leftover text is dropped.

**Given** DB-free tests
**When** they run
**Then** they cover each case above, `javascript:` and `data:` URLs in either field (never picked), several URLs, and empty input.

### Story 9.2: Open a share in the Add Item modal

As a User on Android,
I want SociaList in my share menu, opening a filled-in Add Item form,
So that sending a friend a link takes a few taps (FR-35, FR-32, AD-10, UX-DR26).

**Acceptance Criteria:**

**Given** the web manifest
**When** the PWA is installed on Chrome for Android
**Then** its `share_target` is `GET /share` with the params `title`, `text` and `url`, and SociaList appears in the share menu.

**Given** a share arrives at `/share`
**When** I'm signed in
**Then** the Add Item modal opens through `openAddItem({ mode: 'share', prefill })` over an empty page body, with Link and Title filled from `parseShare`, and I can edit both
**And** List(s) is pre-selected per FR-32: there is no current List on `/share`, so it's the last-added accessible List, else empty. Title autofill applies if Epic 8 shipped.

**Given** `/share` with no params, or params with nothing usable
**When** it opens
**Then** the modal opens empty, as if from the Add item button.

**Given** a browser without share-target support
**When** I use SociaList
**Then** nothing changes, and Add Item works as usual.

### Story 9.3: Where a share lands afterwards

As a User sharing from Android,
I want to end up somewhere sensible after saving or closing,
So that I'm not left on an empty page (FR-20, FR-35, AD-10).

**Acceptance Criteria:**

**Given** the modal in share mode
**When** I save to one List
**Then** I go to that List with the matching toast (S1 or S2).

**Given** the modal in share mode
**When** I save to several Lists
**Then** I go to the lists index with S3, unlike an app-page multi-add, which stays put (FR-20).

**Given** the modal in share mode
**When** I close it without saving
**Then** I go to `/` (the home page) with no prompt, and no Item is created.

**Given** a save fails
**When** the error returns
**Then** the modal stays open with my input, E5 shows, and I don't navigate.

**Given** a network-stubbed browser test
**When** it covers the three outcomes
**Then** each ends on the right route.

### Story 9.4: Share while signed out

As a User whose session expired,
I want a share to survive signing in,
So that I don't have to share again (FR-35, AD-10, UX-DR31).

**Acceptance Criteria:**

**Given** I'm signed out
**When** a share opens `/share?title=…&text=…&url=…`
**Then** I'm sent to `/sign-in?redirect=/share?…`, keeping the full path and query.

**Given** I sign in
**When** `safeRedirect` accepts the redirect
**Then** I land on `/share` and the Add Item modal opens filled in exactly as if I'd been signed in.

**Given** a redirect value pointing off-origin, or `//`-prefixed
**When** sign-in finishes
**Then** it is ignored and I land on `/`.

**Given** a Playwright real-stack flow (Chromium)
**When** a signed-out User opens a share URL, signs in and saves
**Then** the Item is created on the pre-selected List, and the browser ends on that List.

## Epic 10: Reactions  *(Cut-1)*

Anyone who can see an Item reacts with emojis from a fixed set and removes their own reactions. Everyone sees counts, and only the Owner sees who reacted. Nothing counts at people (SM-C1).

### Story 10.1: Reactions in the data model and API

As a User,
I want my reactions stored once per emoji and shown as per-emoji counts,
So that reactions are cheap, consistent and never reveal more than they should (FR-30, AD-2, AD-3, AD-7, AD-8).

**Acceptance Criteria:**

**Given** the migration
**When** it adds `Reaction` (a random `id`, `itemId`, `userId`, `emoji`, `createdAt`, unique `(itemId, userId, emoji)`)
**Then** it cascades on Item delete (and so on List delete) and on User delete (DB tests).

**Given** `packages/shared`
**When** it defines the emoji set 😹 😻 🙀 😿 😼 😽 🙈 🙉 🙊, `reactionGroups()` and `applyReaction()`
**Then** groups come in emoji-set order with retired emoji last, and `users` is ordered by first reaction with the viewer last. These are DB-free tests, and the client never sorts groups.

**Given** the SDL
**When** this story adds `Item.reactionGroups: [ReactionGroup!]!` (`{ emoji, count, viewerHasReacted, users }`) and the `addReaction` and `removeReaction` mutations
**Then** `ReactionGroup.users` has the `OWNER` audience and is `null` for everyone else, and `fields.ts` covers each field
**And** the AD-17 tests are written first: a stranger reacting to an Item by guessed ID, a Contributor reading `users`, no session, and the mutation payload as a Contributor. `Reaction` isn't a Node.

**Given** `addReaction`
**When** it runs
**Then** `canReact` requires that the viewer can see the Item through `itemById` (`NOT_FOUND` otherwise), the emoji must be in the current set (`UserError` otherwise), and a duplicate is a no-op.

**Given** `removeReaction`
**When** it runs for an emoji that has since been retired
**Then** it still removes the viewer's own reaction, and it can never remove another User's.

### Story 10.2: React to an Item

As a User who can see an Item,
I want to add and remove emoji reactions in one tap,
So that I can say "love it" without typing (FR-30, AD-10, UX-DR23).

**Acceptance Criteria:**

**Given** an Item with reactions
**When** its card renders
**Then** the reaction row shows only the emoji it has, as 4px-radius chips (emoji at 16px plus count at 14px), my chips use the selected style, and an "Add reaction" button (`smiley` plus a small `plus`) follows.

**Given** I tap a chip
**When** the toggle runs
**Then** my reaction for that emoji is added or removed optimistically through `applyReaction`, with no success toast.

**Given** I tap "Add reaction"
**When** the Popover picker opens
**Then** it shows the fixed set at chip size, and emoji I've already used appear selected. Picking one adds it (or removes it if selected) and closes the picker. Escape closes it and returns focus to the button.

**Given** a failure
**When** the mutation errors
**Then** the row reverts exactly and E3 "Your reaction got lost on the way 🙀 Try again?" shows.

**Given** each chip
**When** a screen reader reads it
**Then** it hears the emoji, the count and whether I reacted, and the chip meets the reaction-chip target size.

**Given** anywhere in the app
**When** reactions show
**Then** there are no totals, streaks or leaderboards (SM-C1).

### Story 10.3: Owner sees who reacted

As an Owner,
I want to see who left each reaction on my List,
So that I know who enjoyed what (FR-30, AD-3, UX-DR23).

**Acceptance Criteria:**

**Given** I'm the List's Owner
**When** I hover, focus, or long-press a chip
**Then** a Tooltip lists the names comma-separated, ordered by first reaction, with "you" last, and the chip's accessible name includes them ("😹 3: Alice, Carol, you").

**Given** a long-press on touch
**When** it opens the tooltip
**Then** the tooltip stays until the next tap anywhere or 3s, whichever comes first, the following click doesn't toggle my reaction, and the chip suppresses the touch callout, text selection and context menu.

**Given** a non-Owner
**When** they hover, focus or long-press a chip
**Then** no names appear, because `users` is `null` for them.

**Given** the AD-17 audience test
**When** a Contributor's payload from `addReaction` is inspected
**Then** `users` is `null` in every group.

## Epic 11: Choose a home page  *(Cut-1)*

A User sets the lists index or one List as their home page. Sign-in and PWA launch land there, with a silent fallback to the lists index when that List goes away. If this epic is cut, `/` stays the lists index.

### Story 11.1: Choose a home page on the Account page

As a User,
I want to pick which page SociaList opens on,
So that I land straight on the List I check most (FR-37, AD-3, AD-7, UX-DR34).

**Acceptance Criteria:**

**Given** the migration and SDL
**When** this story adds `User.homeListId` (`SetNull` on List delete, written only by `data/`), `Viewer.homeList` (resolved through `visibleLists`, `VIEWER` audience) and `setHomeList(input: { listId | null })`
**Then** `setHomeList` accepts only a List in `visibleLists(viewer)` (`NOT_FOUND` otherwise) or `null` for the lists index
**And** the AD-17 tests cover a List the viewer can't see, ID guessing and no session, and show that `homeList` never appears on `User`.

**Given** the Account page
**When** it loads
**Then** a "Home page" Select offers "Lists index" (the default) followed by every List I can access, in lists-index order.

**Given** I choose a List and save
**When** `setHomeList` runs optimistically
**Then** the S17 toast "Home sweet home 🏠" shows. On failure the Select reverts and E6 shows.

### Story 11.2: Land on my home page

As a User,
I want SociaList to open on my chosen home page,
So that my most-used List is one tap away (FR-37, AD-10).

**Acceptance Criteria:**

**Given** `/` or the wordmark
**When** I open it
**Then** the client resolves `viewer.homeList` fresh on every visit and goes to that List, or to the lists index when it's `null`.

**Given** I sign in with no `redirect`
**When** sign-in succeeds
**Then** I land on my home page. A valid `redirect` (including a share) still wins.

**Given** I sign up from an Invite
**When** sign-up succeeds
**Then** I still land on my first List, whatever the default home page is.

**Given** the installed PWA
**When** I launch it (`start_url: /`)
**Then** I land on my home page.

**Given** a closed share modal (if Epic 9 shipped)
**When** it closes
**Then** I go to the home page.

### Story 11.3: Fall back when my home List goes away

As a User,
I want my home page to quietly become the lists index if my chosen List is gone,
So that I never land on a 404 (FR-38, AD-6, AD-7).

**Acceptance Criteria:**

**Given** my home List is deleted
**When** I next open `/`
**Then** `homeListId` was set to null by `SetNull`, and I land on the lists index with no message.

**Given** every transaction that removes my access to a List (unfriending, removal from the access list, the List set to Private)
**When** it commits
**Then** it also nulls my `homeListId` where it pointed at an affected List, alongside the existing `lastAddedListId` handling. There is one DB test per path.

**Given** a stale `homeListId` that somehow still points at a List I can't see
**When** `viewer.homeList` resolves
**Then** it returns `null` through `visibleLists`, and I land on the lists index.
