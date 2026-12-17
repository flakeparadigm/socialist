---
name: 'SociaList v1'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'layered modular monolith with a viewer-scoped policy/data chokepoint (server); Relay fragment-colocated SPA (client)'
scope: 'SociaList v1, whole system: React PWA, GraphQL API, auth, link previews, MariaDB, media volume, single-container deployment'
status: final
created: '2026-11-22'
updated: '2026-11-22'
binds: [FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, FR-18, FR-19, FR-20, FR-21, FR-22, FR-23, FR-24, FR-25, FR-26, FR-27, FR-28, FR-29, FR-30, FR-31, FR-32, FR-33, FR-34, FR-35, FR-36, FR-37, FR-38, FR-39, NFR-1, NFR-2, NFR-3, NFR-4, NFR-5, NFR-6, NFR-7, NFR-8, NFR-9, NFR-10, NFR-11]
sources:
  - ../../prds/prd-socialist-2026-10-18/prd.md
  - ../../prds/prd-socialist-2026-10-18/addendum.md
  - ../../ux-designs/ux-socialist-2026-11-21/DESIGN.md
  - ../../ux-designs/ux-socialist-2026-11-21/EXPERIENCE.md
  - ../../ux-designs/ux-socialist-2026-11-21/build-notes.md
  - ../../../brainstorming/brainstorm-fullstack-tech-stack-2026-10-17/brainstorm-intent.md
  - ../../../brainstorming/brainstorm-fullstack-tech-stack-2026-10-17/api-authz-test-checklist.md
companions: []
---

# Architecture Spine — SociaList v1

## Design Paradigm

**Server: layered modular monolith.** One Node process (Hono) hosts the GraphQL API (Yoga), Better-Auth, the preview pipeline and the static SPA. All user data passes through one **viewer-scoped policy + data layer**. Modules import each other only as AD-1's table allows.

**Client: Relay SPA.** TanStack Router routes preload Relay queries. Components declare their data as colocated fragments. The Relay store is the only client data cache.

**Shared contract:** `packages/shared` holds the SDL and the rule functions both sides use.

```mermaid
flowchart TD
  subgraph web["apps/web"]
    R[routes] --> F[features] --> RE[relay]
    F --> UI[ui / theme]
  end
  subgraph server["apps/server"]
    H[http] --> G[graphql]
    H --> A[auth]
    H --> S[services]
    G --> S
    G --> D[data]
    S --> A
    S --> D
    S --> PV[previews]
    S --> M[media]
    A --> SYS[data/system]
    H --> SYS
    S --> SYS
    PV --> SYS
    SYS --> P
    PV --> SF[fetch]
    PV --> M
    PV --> D
    D --> P[policy]
    S --> P
    D --> PR[(Prisma client)]
    SYS --> PR
    C[cli] --> A
    C --> SYS
  end
  SH[packages/shared]
  web --> SH
  server --> SH
```

## Invariants & Rules

### AD-1 — Module boundaries [ADOPTED]

- **Binds:** all code
- **Prevents:** reaching the database or network around policy, import cycles, and client/server cross-imports.
- **Rule:** Each server module may import only the modules listed beside it. The lint import-boundary config mirrors this table one-to-one, and `core/` and `packages/shared` are importable everywhere.

  | Module | May import |
  | --- | --- |
  | `http` | `graphql`, `auth`, `services`, `data/system` (for `/healthz`) |
  | `graphql` | `services`, `data` |
  | `services` | `auth` (only `auth.api.*` and `auth/verifyPassword`), `data`, `data/system`, `policy`, `previews`, `media` |
  | `auth` | `data/system`, Better-Auth's adapter |
  | `previews` | `fetch`, `media`, `data`, `data/system` |
  | `data` | `policy`, Prisma client |
  | `data/system` | `policy`, Prisma client |
  | `policy`, `fetch`, `media` | nothing beyond `core` |
  | `cli` | `auth`, `data/system` |
  | `core` | nothing app-level. It holds config, logger, clock, ID generator, `clientIp`, and error types. |

  - **Database access.** Only `data/**` imports the generated Prisma client, except that `auth/` goes through Better-Auth's adapter.
  - **Transactions.** They are opened only by `data.tx(fn)`. Inside Better-Auth hooks, the only transaction is Better-Auth's own (AD-13).
  - **Unscoped reads and writes.** `data/system/**` holds the only viewer-less code: onboarding, the invite validity check, Admin stats, the sweep and the CLI. It returns aggregates, IDs or the named narrow views only.
  - **Network access.** Only `fetch/` makes outbound HTTP.
  - **Client.** `apps/web` never imports `apps/server`. Its order is `routes → features → relay, ui, theme`.

### AD-2 — Viewer-scoped authorization chokepoint [ADOPTED]

- **Binds:** NFR-1, NFR-2, NFR-8, FR-12, FR-17 to FR-20, FR-24, FR-25, FR-27 to FR-30, FR-32, FR-37
- **Prevents:** visibility logic re-implemented per path, and lookups, counts, payloads or write-time checks that disagree and leak.
- **Rule:**
  - **Visibility builders.** `policy/` defines visibility once, as Prisma `where` builders that take a non-null `Viewer`:
    - `visibleLists`: the viewer is the Owner, or all three hold: `visibility ∈ {SHARED_LIMITED, SHARED_OPEN}`, the viewer is on the access list, and the viewer is a Friend of the Owner.
    - `visibleItems`: the Owner sees all Items, archived included. A non-Owner's visibility depends on the List's `visibility`, and every value is handled:
      - `SHARED_OPEN`: all unarchived Items.
      - `SHARED_LIMITED`: the viewer's own unarchived Items.
      - anything else: none.
    - `visibleFriendRequests`: the viewer is a party to the request.
    - `visibleInvites`: the Admin only.
  - **Named Item scopes.** Every surface names one of these and never composes its own filter:

    | Scope | Definition | Used by |
    | --- | --- | --- |
    | `itemById` | `visibleItems` | `node(id)`, mutation-payload re-reads, write-time lookups, reactions, media authorization |
    | `listPageItems` | `itemById` and not archived | the List page |
    | `archivedItems` | `itemById` and archived and the viewer is the Owner | the Archived items page |
    | `orderingItems` | `itemById` | AD-5 ordering only |
    | `unreadItems` | `itemById` and `isRead = false` and the viewer is the Owner | unread counts |

  - **Every read ANDs a builder.** That includes lookups, connections, counts, aggregates and write-time lookups about other rows. A miss returns `null`, identical to not-existing.
  - **Users.** They are reachable only through:
    - `user(username)`, an exact case-insensitive match;
    - `node(id)`;
    - as children of a visible row: author, access list, friends, request parties, or reaction users;
    - `Query.admin.users` (AD-12).

    No other User collection exists.
  - **Addable Lists.** `addableLists(viewer)` equals `visibleLists(viewer)` in v1. It backs the Add Item picker and `canAddToList` only.
  - **Write predicates.** Write authorization is a named predicate in `policy/`: `canAddToList`, `canEditItem`, `canDeleteItem`, `canSetItemState`, `canReact` and `canManageList`.
    - Services evaluate the predicate inside the write's `data.tx`, after `SELECT … FOR UPDATE` on the parent List row, or on both User rows in pair order for friend writes. A single-row update puts the condition in its `WHERE` clause instead.
    - The predicate runs before validation. False gives `NOT_FOUND`.
  - **Permission facts:**
    - Only the Owner can change Item state (Read, Done, Archived).
    - Only the author can edit an Item, never while it is archived (FR-24). That holds for an Owner who is also the author.
    - The author or the Owner can delete an Item. While it is archived, only the Owner can.
    - Reacting requires that the viewer can see the Item.
  - **The Admin is an ordinary viewer for content.** No builder branches on role.

### AD-3 — Field audiences and views [ADOPTED]

- **Binds:** FR-5, FR-6, FR-17, FR-26, FR-30, NFR-8
- **Prevents:** private fields leaking because their parent was visible, through payloads, derived fields, new fields or optimistic updates.
- **Rule:**
  - **The audience table.** `policy/fields.ts` lists **every** field of every Node and view type by name, with exactly one audience: `PARENT`, `OWNER`, `SELF`, `ADMIN` or `VIEWER`.
    - There is no default and no wildcard.
    - CI fails if the SDL and the table differ in either direction.
    - Adding an `OWNER`, `ADMIN` or `SELF` field requires its AD-17 audience test in the same change.
  - **Fixed audiences:**

    | Audience | Fields |
    | --- | --- |
    | `OWNER` | `Item.isRead`, `ReactionGroup.users`, `List.unreadCount`, `List.visibility`, `List.access`, `List.archivedItems` |
    | `VIEWER` | all of `Viewer` |
    | `ADMIN` | all of `AdminQueries` and `AdminUserRow` |
  - **Every object leaving `data/` is a view, never a Prisma row.** Redaction rules live in `policy/`, and data-layer view mappers are their only callers.
    - Owner-only fields resolve to `null` for anyone else.
    - "Owner" is decided only by `viewer.id === list.ownerId`, loaded in the same query. Authorship never grants an Owner field.
    - Mutation payloads re-read the changed nodes through `itemById` and the other read functions.
  - **Banned fields.** `Item` exposes no `updatedAt`, and no type exposes `createdAt` of rows the viewer can't see.
  - **Reactions.** They are exposed only as `Item.reactionGroups: [ReactionGroup!]!`, where a group is `{ emoji, count, viewerHasReacted, users }`.
    - Groups are built by `reactionGroups()` from `packages/shared`, in emoji-set order with retired emoji last.
    - `users` is listed by first reaction, with the viewer last.
  - **Capability flags.** Flags are computed from the same predicates: `Item.viewerCanEdit`, `viewerCanDelete`, `viewerCanSetState` and `List.viewerIsOwner`. Client menus and controls render only from these.
  - **Client rules for restricted fields.**
    - Unread UI renders only on `isRead === false`.
    - An optimistic response may write an `OWNER` field only when the store shows `viewerIsOwner = true` for the List concerned. Otherwise restricted fields are copied unchanged.
    - Only Owner views order, bold or count by Read.

### AD-4 — Item state transitions are server-owned [ADOPTED]

- **Binds:** FR-24, FR-26 to FR-29
- **Prevents:** Done failing to mark Read, edits resetting state, and non-Owner state changes.
- **Rule:**
  - **Storage.** State is three columns on the Item: `isRead`, `isDone` and nullable `archivedAt`.
  - **Initial Read.** `isRead` starts true only when the author is the List's Owner.
  - **Done also marks Read.** `isDone = true` sets `isRead = true` in the same write. `isDone = false` leaves Read alone.
  - **Edits leave state alone.** An edit to the title or link never touches state.
  - **Archiving.** Archive touches neither Read nor Done, and unarchive never re-stamps `createdAt`.
  - **Following a link.** When an Owner follows an Unread link, the client fires an optimistic `setItemRead` and opens the link normally. There is no redirect endpoint.

### AD-5 — The server owns every sort order [ADOPTED]

- **Binds:** FR-6, FR-9, FR-17, FR-19, FR-29, FR-30, NFR-8
- **Prevents:** client sorting, unstable order, and orderings that leak Read or others' activity.
- **Rule:** The client never sorts. Placing a reaction group by the shared emoji-set index is not sorting. Every order ends with `id desc`.

  | Surface | Order |
  | --- | --- |
  | List page and Archived items, Owner | `isRead asc, isDone asc, createdAt desc` |
  | List page, everyone else | `isDone asc, createdAt desc` |
  | `Viewer.lists` (lists index), `User.lists` (Profile) | `max(createdAt)` over `orderingItems(viewer)` per List, newest first, else `List.createdAt` |
  | Friends sections, Admin users, access-list choices | `username asc` |
  | Add Item picker, home-page choices | lists-index order |
  | Admin invites | `createdAt desc` |

  - **Lists-index outcomes.** Each of these has one database test:
    - The Owner's order uses the newest Item, archived included.
    - A shared-open Contributor's order uses the newest unarchived Item.
    - A shared-limited Contributor's order uses their own newest unarchived Item.
  - **Computing the lists index.** It is computed per request from policy-scoped queries (visible Lists, then a `groupBy` over the scope). There is no raw SQL that restates policy and no stored activity field.
  - **Unread count.** `List.unreadCount = count(unreadItems)`, and it is Owner-only.

### AD-6 — Friendship, requests and access list [ADOPTED]

- **Binds:** FR-7 to FR-12, FR-18, FR-38
- **Prevents:** mirrored rows, divergent friendship checks, races, private Lists with live access, and stale pointers after access ends.
- **Rule:**
  - **Friendship.** `Friendship(userAId, userBId)` stores one row per pair with `userAId < userBId`, enforced by a `CHECK` in migration SQL and a unique pair index. The order is canonicalization only. One `data/friendship` helper builds pair keys and checks.
  - **Friend requests.** `FriendRequest(userAId, userBId, fromId)` is pair-keyed, unique per pair, and has no status.
    - Accept, decline and cancel all delete the row. After a decline, the sender's view shows no request on its next load, with no notice.
    - A send that finds a reverse request accepts it in the same transaction.
    - A unique violation retries once.
    - Sending to yourself, a Friend, or a pair that already has a pending request gives a `UserError`.
  - **Access list.**
    - `ListAccess(listId, userId)`: adding a User requires that they are a Friend at write time.
    - `updateListSettings` with `PRIVATE` and a non-empty access list returns `UserError { code: PRIVATE_HAS_NO_ACCESS }`.
    - Set-private, every access insert and the settings save each run in one `data.tx` holding the List row lock. An insert re-checks that `visibility != PRIVATE`.
  - **Unfriending** deletes the Friendship and both Users' `ListAccess` rows on each other's Lists in one transaction. `visibleLists` re-checks friendship at read time as the backstop.
  - **Visibility changes.** Switching to private deletes `ListAccess`. Switching between the two shared levels keeps it.
  - **Losing access.** Any transaction that removes a User's access to a List (unfriend, access removal, set-private) also nulls that User's `homeListId` and `lastAddedListId` where they point at an affected List.

### AD-7 — Deletion semantics are enforced by the schema [ADOPTED]

- **Binds:** FR-13, FR-16, FR-22, FR-32, FR-38
- **Prevents:** orphaned rows, wrong cascades, and stale pointers.
- **Rule:**
  - **User delete:**
    - `Item.authorId` is nullable with `SetNull`, rendered as "deleted user".
    - Lists, Friendships, FriendRequests, `ListAccess` rows, Reactions and created Invites cascade.
    - `User.invitedById` is `SetNull`.
    - A User with `role = 'admin'` can't be deleted through the app.
  - **List delete** cascades to its Items, `ListAccess` rows and Reactions.
  - **User pointers.** `homeListId`, `lastAddedListId` and `firstListId` are `SetNull`. They are exposed only on `Viewer`, resolved through `visibleLists`. A List that isn't visible gives `null`.
  - **Multi-List add.** `createItems` sets `lastAddedListId` to the first submitted List, in the same transaction, and its payload returns `viewer { lastAddedList }`.
  - **Previews.** `LinkPreview` rows are never cascaded. The sweep removes them (AD-14).

### AD-8 — One shared package holds the contract and the rules [ADOPTED]

- **Binds:** FR-3, FR-5, FR-21, FR-22, FR-30, FR-35
- **Prevents:** client, server and auth library validating or computing differently, and SDL drift.
- **Rule:**
  - **The SDL.** `packages/shared/schema/*.graphql` is the only SDL. The Relay compiler and the server codegen both read it.
  - **Shared rules.** These live only in `packages/shared`, and the server always re-validates with them:
    - username pattern `^[A-Za-z0-9_-]{1,32}$`
    - 10-character password minimum
    - allowed link schemes
    - emoji set
    - length limits
    - `parseShare`
    - `normalizeUrl` and `previewKey(url) = sha256hex(normalizeUrl(url))`
    - `reactionGroups` / `applyReaction`
    - `safeRedirect`
    - `UserErrorCode`
    - `ITEMS_ALL`
  - **Better-Auth config** is built from these rules (AD-11).
  - **Reactions.** Adding a reaction validates against the current emoji set. Removing one does not.

### AD-9 — GraphQL API conventions

- **Binds:** all API surface, NFR-2, FR-3, FR-6, FR-7, FR-9, FR-33
- **Prevents:** inconsistent errors, existence leaks, viewer data on shared types, store collisions, and unbounded queries.
- **Rule:**
  - **Errors.** Every GraphQL error carries exactly one code:
    - Our errors use `UNAUTHENTICATED`, `NOT_FOUND` or `INTERNAL`. `NOT_FOUND` is byte-identical for missing and forbidden, and malformed or wrong-type IDs behave as missing. Error `extensions` carry only `code`, and the response-level `extensions.viewerId` is the only other extension: no request ID, timestamp or timing.
    - Yoga's own errors are mapped to these by a Yoga plugin.
  - **Mutations.**
    - A mutation takes one `input` and returns `{ <changed nodes, re-read>, userErrors: [UserError!]! }`, where a `UserError` is `{ field, code: UserErrorCode, message }`.
    - A delete returns `deleted<Type>Id`. `removeFriend` also returns `removedListIds`: the ex-Friend's Lists that were in `visibleLists(viewer)` before the delete.
  - **Reads.** Possibly-inaccessible lookups are nullable: `list(id)`, `user(username)`, `node(id)`. `null` means 404.
  - **Node registry.** `node(id)` dispatches only through a registry: `List`, `Item`, `User`, `FriendRequest`, `Invite`, each scoped by its AD-2 builder. Anything else returns `null`. `Reaction`, `LinkPreview`, `ListAccess` and `Friendship` aren't Nodes.
  - **IDs.** Global IDs wrap one random DB ID. Connection cursors are Item global IDs.
  - **`Viewer`.** `viewer: Viewer` is a singleton with **no `id`**. It carries:
    - `user: User!`, the only identity reference ("is this me" is `x.id === viewer.user.id`);
    - `role` and `email`;
    - `homeList`, `lastAddedList`, `firstList`;
    - `lists`, which is the lists index;
    - `addableLists`, which is only for the Add Item picker;
    - `friends`, `incomingFriendRequests`, `sentFriendRequests` and `incomingFriendRequestCount`.
  - **`User`.** `User` carries only:
    - `id` and `username` (the display form);
    - `viewerRelationship`: one of `SELF`, `FRIEND`, `OUTGOING_REQUEST`, `INCOMING_REQUEST`, `NONE`;
    - `pendingRequest`;
    - `lists`, scoped.
  - **Admin.** `Query.admin: AdminQueries` is `null` unless the viewer is the Admin, and the Admin URL renders the shared 404 on `null`. It holds:
    - `users: [AdminUserRow!]!`, where a row is `{ user, email, itemsTotal, items30d, listsOwned, viewerCanDelete }`, counted live;
    - `invites: [Invite!]!`, where an Invite is `{ id, description, url, status, createdAt }`.
  - **List.**
    - `List.items(first)` and `List.archivedItems(first)` are connections. The client passes `ITEMS_ALL`, the server returns everything, and `hasNextPage` is always false.
    - `List.archivedItems` is `null` unless the viewer is the Owner.
  - **`createItems`.** Adding to N Lists is one all-or-nothing call that returns each new edge with its List.
  - **Accepted NFR-2 exceptions.** Username existence through `user(username)`. Email in use, revealed at sign-up and email change. Username taken, revealed at sign-up to holders of a valid Invite.
  - **Signed out.** An operation runs signed out only when its root selection is exactly `inviteIsValid(id): Boolean!`. A Yoga plugin enforces this before execution. It returns `false` for every invalid case, and the sign-up page renders the shared 404 on `false`. The sign-up page shows no inviter or other data.
  - **Transport.** A Hono guard admits only `POST` with `content-type: application/json` (405 and 415 otherwise).
    - Yoga runs with multipart off, batching off and introspection off in production.
    - `@graphql-yoga/plugin-csrf-prevention` is on.
    - graphql-armor limits: max aliases 15, depth 10, tokens 2000.
  - **`viewerId`.** Every response carries `extensions.viewerId` (`null` signed out).

### AD-10 — Client data and mutation rules

- **Binds:** FR-3, FR-20, FR-26, FR-29, FR-32, FR-33, FR-35, FR-38, NFR-9, NFR-11, all optimistic interactions (EXPERIENCE › State Patterns)
- **Prevents:** cross-user or stale data, two sources of auth state, the wrong loading pattern, divergent store updates, and offline-cached data.
- **Rule:**
  - **Auth state.** The `viewer` query is the only source of auth state.
    - `features/auth/api.ts` is the only caller of `/api/auth/*`, using plain `fetch`. `apps/web` never imports `better-auth/client` or `better-auth/react`.
    - After sign-in, sign-up or sign-out, it creates a new Relay Environment and posts `auth-changed` on `BroadcastChannel("sl-auth")`. Other tabs reload when they receive it.
    - When `extensions.viewerId` differs from the Environment's, or any `UNAUTHENTICATED` arrives, the client disposes the Environment and goes to `/sign-in?redirect=<path+query>`.
  - **Freshness.** Every data route loads `network-only` through `loadQuery` in its loader, with `defaultPreload: 'intent'` and `defaultPreloadStaleTime: 0`. Refs are disposed.
    - The app shell (top bar, `viewer`, badge count) refetches on every navigation.
    - The Add Item modal loads `viewer.addableLists` `network-only` each time it opens.
  - **Navigation.**
    - `/` resolves `viewer.homeList` on every visit, and so does the wordmark. A `null` home goes to the lists index.
    - After sign-up, the client navigates to `viewer.firstList`.
    - After an add (FR-20):
      - One List: go to that List.
      - Several Lists from an app page: stay where you are.
      - Several Lists from the share route: go to the lists index.
      - Closing the share modal: go to the home page.
  - **One Add Item modal.** `AddItemModal` is mounted once in the app shell and opened only through `openAddItem({ mode, prefill })`.
    - The current List for FR-32 comes only from the `/lists/$listId` route match, and only when that List is in `addableLists`.
  - **Optimistic updates.** Every mutation is optimistic, with an exact revert and a toast on error.
    - **Exceptions.** These use a loading button instead: Sign in, Sign up, Add Item submit, Edit Item save, Create list, Create invite, Reset password, username or password change, and email change (its taken-error comes from the server).
    - **`resolveLinkPreview`** is neither optimistic nor toasted.
  - **Owner state toggles.** The Owner's optimistic `setItemDone(true)` also writes `isRead: true`.
  - **Store updates.** Each mutation has exactly one optimistic updater, in `features/<area>/mutations/<name>.ts`.
    - `packages/shared/mutation-effects.md` lists, per mutation, the connections it edits and the scalars it writes.
    - Every payload returns the affected records re-read, plus `viewer { incomingFriendRequestCount }` where that count changes.
  - **Connection keys are fixed:** `ListPage_items`, `ArchivedItems_items`, `Viewer_lists`, `Viewer_addableLists`, `Viewer_friends`, `Viewer_incomingFriendRequests`, `Viewer_sentFriendRequests`, `UserProfile_lists`.
    - A new Item is prepended into `ListPage_items` only.
    - Archive removes the edge and records its neighbour. Undo inserts after the neighbour, then before the next one, then prepends.
    - Unarchiving on the Archived items page removes the edge there only.
    - Nothing re-sorts until the next load.
  - **Service worker.**
    - Registration: `registerType: 'autoUpdate'`, `injectRegister: 'script'`.
    - Precache: static assets only.
    - `navigateFallbackDenylist`: `/graphql`, `/api/*`, `/media/*`, `/healthz`. None of these are runtime-cached.
    - The manifest's `start_url` is `/`, and its `share_target` is `GET /share` with `title`, `text` and `url`, parsed by `parseShare`.
  - **Redirects.** A `redirect` value is used only if `safeRedirect` accepts it: a path matching `^/(?![/\\])` that resolves to the same origin.

### AD-11 — Authentication [ADOPTED]

- **Binds:** FR-3, FR-4, FR-5, NFR-3, NFR-4, NFR-9
- **Prevents:** auth-library defaults or endpoints contradicting the PRD, spoofable client IPs, sessions that stop sliding, and mass assignment.
- **Rule:**
  - **Setup.**
    - The adapter is `prismaAdapter(prisma, { provider: "mysql", transaction: true })`.
    - `baseURL` and `trustedOrigins` are set to `PUBLIC_BASE_URL`.
    - `advanced.database.generateId` is the `core` ID generator.
  - **Endpoint allowlist.** Hono forwards exactly `POST sign-in/username`, `POST sign-up/email` (gated by AD-13) and `POST sign-out`.
    - Paths containing `%`, `//`, `..`, a trailing `/` or uppercase are rejected.
    - The forwarded request is rebuilt from `PUBLIC_BASE_URL` plus the path, with the original method and body and only the `cookie`, `content-type` and `origin` headers.
    - Every other `/api/auth/*` request returns the shared 404. That includes `get-session` and `admin/*`.
  - **Account actions.** Account and Admin actions are GraphQL mutations in `services/` that call `auth.api.*` server-side.
    - **Username and password changes** first call `auth/verifyPassword(userId, pw)`.
    - **Email change** uses `changeEmail: { enabled: true, updateEmailWithoutVerification: true }`. Our service checks uniqueness first (`EMAIL_TAKEN`). Email is trimmed and lowercased before every write.
    - **Password change** uses `revokeOtherSessions: true`.
  - **Who writes which column.**
    - Better-Auth owns `username`, `displayUsername`, `email`, `role` and credentials.
    - App columns (`homeListId`, `lastAddedListId`, `firstListId`, `invitedById`, `onboardedAt`) are `user.additionalFields` with `input: false`, written only by `data/`.
    - The `hooks.before` for sign-up rejects body keys outside `{ username, email, password, name, inviteId }`. It sets `displayUsername = username` as typed, and `name = username`.
    - A username change writes `username = lower(input)` and `displayUsername = input` in one call.
    - Lookups and URLs use `username`. The UI shows `displayUsername`.
  - **Username plugin.** It is configured with `minUsernameLength: 1`, `maxUsernameLength: 32`, `usernameValidator` set to the shared pattern, and `emailAndPassword.minPasswordLength: 10`.
  - **Sessions.**
    - `session.expiresIn` is `60*60*24*30` and `updateAge` is `60*60*24`.
    - `cookieCache` is off.
    - The cookie is `HttpOnly`, `Secure` and `SameSite=Lax`.
    - The GraphQL and `/media` middleware resolve the session with `auth.api.getSession` and forward any refreshed `Set-Cookie`.
    - A resolved session with `onboardedAt` null runs `data/system/onboarding.ensure`.
  - **Rate limiting.**
    - **Client IP.** `core/clientIp(c)` uses the socket peer from `getConnInfo`. If the peer isn't in `TRUSTED_PROXIES` (Traefik's exact address or subnet), it overwrites `X-Forwarded-For` with the peer before Better-Auth runs.
    - **Better-Auth limits.** `rateLimit: { enabled: true, storage: "database" }`, plus a `customRules` entry for `/sign-in/username`.
    - **Limits outside Better-Auth.** These count executions per `clientIp`, or per viewer and IP: `verifyPassword`, `inviteIsValid` and `resolveLinkPreview`.
  - **Sign-in errors.** The client shows a 429 as the rate-limit copy and anything else as the general copy.

### AD-12 — Admin is a restricted role the app can never grant [ADOPTED]

- **Binds:** FR-1, FR-2, FR-6, FR-13, FR-39
- **Prevents:** promotion, creation or impersonation through any path, an Admin content bypass, and unrevoked sessions after a reset.
- **Rule:**
  - **The admin role.** The admin plugin's custom `admin` role grants only `user: [list, get, set-password, delete]` and `session: [revoke]`. That means no `create`, `set-role`, `update`, `set-email`, `set-phone`, `impersonate` or `ban`.
    - `user` is `ac.newRole({})`.
    - `adminUserIds` is never configured.
    - The plugin's HTTP routes are blocked (AD-11). App code never calls `auth.api.listUsers` or `getUser`.
  - **Creating the first Admin.** `role = 'admin'` is set only by `cli/create-admin`. It runs inside one `runWithTransaction`:
    1. Set the bootstrap marker in `auth/signupContext`. Only the CLI may set it, enforced by lint, and it is accepted only while no admin exists.
    2. `createUser({ role: 'admin' })`.
    3. `linkAccount` with the hashed password.
    4. `onboarding.ensure`.
  - **Resetting a password.** `resetUserPassword` generates a CSPRNG password, sets it through `auth.api.setUserPassword`, revokes that User's sessions, and returns the password once. It is never logged.
  - **Admin data.** Stats and rows come only from `data/system/admin` after `policy.isAdmin(viewer)`.
  - **Invite URLs** are built from `PUBLIC_BASE_URL`.

### AD-13 — Invite-gated sign-up and onboarding [ADOPTED]

- **Binds:** FR-1, FR-2, FR-3, NFR-2
- **Prevents:** open sign-up, double use, an Invite burned by a failed sign-up, a bootstrap bypass, and half-onboarded accounts.
- **Rule:**
  - **The Invite.** `Invite(id, description, createdById, createdAt, expiresAt = createdAt + 7d)`. The ID is a random value of at least 128 bits and is the token. A `socialist-invite` Better-Auth server plugin declares the model.
  - **Check first (`hooks.before` on `sign-up/email`).** It consumes nothing. It checks:
    - the body allowlist (AD-11);
    - that `inviteId` exists and is unexpired;
    - the username pattern, and that the username is free ignoring case;
    - that the email is free;
    - the password minimum.

    A bad Invite returns the shared 404. Field failures throw `APIError("BAD_REQUEST", { code: "USER_ERRORS", userErrors })` using the shared `UserErrorCode`.
  - **Claim inside the transaction.** `databaseHooks.user.create.before` claims the Invite only when `ctx.path === "/sign-up/email"`. The only other accepted caller is the CLI's bootstrap marker, and anything else throws.
    - The claim is `(await getCurrentAdapter(ctx.context.adapter)).deleteMany` on the Invite, for that `id` with `expiresAt > now`, and it must delete exactly 1 row.
    - It returns `{ data: { invitedById } }`.
    - Because the adapter is transactional, a failed sign-up rolls the claim back.
  - **Onboarding.** `data/system/onboarding.ensure(userId)` runs in a transaction and locks the User row. If `onboardedAt` is already set, it does nothing. Otherwise it:
    - creates the private first List;
    - sets `firstListId`;
    - creates the Friendship with `invitedById`, when present;
    - sets `onboardedAt`.

    It runs from `user.create.after`, where it is caught and logged and never fails the response. It runs again when a session resolves with `onboardedAt` null.
  - **Same response for every bad Invite.** Expired, used, deleted and unknown Invites are indistinguishable everywhere.

### AD-14 — Outbound fetch and link previews

- **Binds:** FR-22, FR-23, FR-24, NFR-6, NFR-7, NFR-8, NFR-10
- **Prevents:** SSRF, the browser contacting linked sites, cross-user preview oracles, divergent preview writers, and unbounded resource use.
- **Rule:**
  - **`fetch/safeFetch`** wraps `guarded-fetch` (pinned exactly). It is the only outbound path. It:
    - rejects private, loopback, link-local, metadata and IPv6-mapped addresses at connect time;
    - re-checks every redirect hop, up to 5;
    - sets an overall deadline of about 8s with an `AbortSignal` that covers the body;
    - caps every body by streaming it;
    - accepts `text/html` for pages and `image/*` for images, and nothing else.
  - **The preview writer.** `previews/ensurePreview(url)` is the only writer.
    - It upserts `LinkPreview` on `urlHash = previewKey(url)` (unique), sets `lastUsedAt`, and allows a single fetch per hash, with at most 2 fetches running at once.
    - Items store `linkUrlHash` (indexed) and join on it at read time. There is no foreign key and no backfill.
  - **Fetch outcomes.**
    - Missing metadata is stored as "no preview".
    - A transient failure (timeout or 5xx) is stored as `TRANSIENT`. The sweep is the only retrier, and retries once after 24 hours.
    - Nothing refreshes previews on a schedule. An edited link gets its own preview (FR-24).
  - **Parsing.** `metascraper([title(), image()])` is built in one file, with the final URL. A lint rule bans every other `metascraper-*` and `@metascraper/helpers` import.
  - **Autofill.** `resolveLinkPreview(input: { url })` returns `{ title, imageUrl } | null`.
    - It never returns an error.
    - Whether the preview was cached, fetched, failed or rate-limited, it doesn't answer before 1s from the start of the request.
    - Previews never expose an ID, a time, a status or a reference count.
  - **Create and edit** call `ensurePreview` in the background and don't wait for it.
  - **Images.** `sharp` re-encodes them to WebP: longest edge at most 800px, file at most 200 KB, `concurrency(1)`, cache off.
    - Files are written atomically to `MEDIA_DIR/<previewId>.webp`.
    - Only the server builds `imageUrl`.
  - **Serving media.** `services/media.authorizePreviewImage(viewer, previewId)` allows an image when the viewer can see an `itemById` row using that preview, or when `resolveLinkPreview` returned it to this session within the last hour.
    - A denied or missing image gives the identical 404.
    - Headers: `Content-Type: image/webp`, `nosniff`, `Cache-Control: private, no-cache` and an `ETag`.
  - **The sweep** runs at startup and then daily. In one statement it deletes rows with `lastUsedAt` older than 24 hours that no Item references. It unlinks their files after commit, then removes any orphan files.

### AD-15 — User content is inert text; headers are strict

- **Binds:** NFR-5, NFR-6, NFR-8, FR-21
- **Prevents:** stored XSS, and a CSP that breaks Mantine or gets loosened ad hoc.
- **Rule:**
  - **Rendering.** All user and preview text renders as React text. `dangerouslySetInnerHTML` is banned by lint.
  - **Links.** An `href` is emitted only after the shared scheme validator passes, with `rel="noopener noreferrer"` and `target="_blank"`.
  - **Self-hosted assets.** Fonts, icons and illustrations are bundled.
  - **No `ColorSchemeScript`.** `<ColorSchemeScript>` is never rendered. If a pre-paint colour-scheme script is ever needed, it's a same-origin file.
  - **Headers.** Hono `secureHeaders` sends exactly this CSP:

    ```
    default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
    img-src 'self' data:; font-src 'self'; connect-src 'self';
    manifest-src 'self'; worker-src 'self'; frame-ancestors 'none';
    base-uri 'self'; form-action 'self'
    ```

  - **Third parties.** There are none, and no analytics. A Playwright check asserts that first load produces no CSP violations.

### AD-16 — Deployment, runtime and environments [ADOPTED]

- **Binds:** NFR-5, NFR-10, FR-36, FR-39
- **Prevents:** config drift, migrations racing start, half-configured boots, and dev setups that diverge from same-origin.
- **Rule:**
  - **Image.** One image, built in CI for `linux/amd64` (the deploy target), from a multi-stage Dockerfile that stays multi-arch-capable (no hard-coded platform or arch-specific step). Hono serves the SPA, `/graphql`, `/api/auth/*`, `/media/*` and `/healthz` (which pings the DB) on `PORT`, bound to `0.0.0.0`.
  - **Deployer responsibilities.** The deployer supplies MariaDB, a media volume and Traefik for TLS. The deployer also backs up both the DB and the volume.
  - **Config** is env-only and validated at startup, and the app exits if any value is invalid: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `PUBLIC_BASE_URL`, `TRUSTED_PROXIES`, `MEDIA_DIR`, `PORT`.
  - **Commands.** `migrate` and `create-admin` are separate commands in the same image. Neither runs on app start.
  - **Upgrades.** Stop the app, run `migrate` (forward-only), then start it. Downtime is accepted, and rollback means restoring a backup.
  - **Collation.** The DB default collation is case-sensitive or binary. Username case-insensitivity comes from lowercasing (AD-11).
  - **Runtime.**
    - The Prisma MariaDB pool holds about 5 connections.
    - The base image is musl (or uses jemalloc) for `sharp` and `re2`.
    - pnpm `allowBuilds` lists only the native dependencies (`sharp`, `re2`) and `@prisma/engines`, whose postinstall installs the schema-engine binary so `migrate` works offline.
    - The Node heap is capped to fit NFR-10.
    - On SIGTERM the app drains requests, then closes the pool.
  - **Logging.**
    - Pino writes JSON to stdout.
    - It redacts passwords, cookies, `authorization`, `set-cookie` and reset payloads.
    - It logs paths without query strings.
    - Monitoring is `/healthz` plus the logs.
  - **Dev.**
    - Docker Compose runs MariaDB for dev and for tests.
    - The Vite dev server proxies `/graphql`, `/api` and `/media` to the server. No environment uses CORS.
    - Vite's `build.target` and browserslist are set to the FR-36 browser matrix, in one place.
  - **CI on every change.** It runs:
    - Oxlint, with the boundary rules;
    - typecheck;
    - the Relay compiler and codegen drift checks;
    - the audience-table check;
    - the DB-free tests;
    - the MariaDB suite;
    - Playwright;
    - the image build.

### AD-17 — Test tiers: the DB only where the logic is SQL

- **Binds:** NFR-1, NFR-2, NFR-7, FR-3, FR-5, FR-39, all stories
- **Prevents:** slow DB-by-default suites, authz tests that only test a mock, and security suites that later stories skip.
- **Rule:**
  - **What runs against MariaDB.** A test touches MariaDB only if what it checks lives in SQL:
    - the data layer, the API authz suite and `/media` authorization;
    - constraints, cascades and the `CHECK`;
    - row locks and races;
    - collation-dependent behaviour;
    - the sign-up transaction.

    The suite uses one MariaDB per run, migrated once, with a database per worker.
  - **Everything else is DB-free:**
    - policy predicates and shared functions;
    - `safeFetch` address checks, with DNS stubbed;
    - Relay mock-environment component tests;
    - network-stubbed browser tests for non-auth UI flows. These use Playwright `page.route` with recorded GraphQL responses.
  - **For every new type or field.** Before the resolver exists, write authz tests covering:
    - `node(id)` from a stranger's session;
    - nested data;
    - the field's audience;
    - ID guessing;
    - no session;
    - the mutation payload as a Contributor.
  - **Standing suites.** These must stay green:
    - **Admin escalation:** every blocked plugin action is rejected, including every blocked `/api/auth/*` path and its normalization variants.
    - **Sign-up:**
      - Each forbidden body key and a mismatched `displayUsername` are rejected.
      - A forced `linkAccount` failure leaves the Invite and creates no User.
      - Concurrent use of one Invite lets exactly one sign-up succeed.
    - **Access:** a concurrent set-private and add-access never leaves a private List with access.
    - **safeFetch SSRF:** private addresses, IPv6-mapped addresses, IP literals, DNS rebinding, redirect-to-private, and the size and time caps.
    - **Proxy spoof:** a spoofed `X-Forwarded-For` from an untrusted peer is ignored.
    - **Sliding session:** the cookie extends after `updateAge`.
    - **Lists-index:** the per-role outcomes from AD-5.
  - **Playwright** runs only a few real-stack auth, share and CSP flows.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming | Glossary terms verbatim in code and SDL. SDL types are PascalCase, fields camelCase, enum values SCREAMING_CASE (`PRIVATE`, `SHARED_LIMITED`, `SHARED_OPEN`). Mutations are `verbNoun` (`createItems`, `setItemDone`, `updateListSettings`). Prisma models are singular PascalCase. |
| IDs | One generator (`core/ids`) for every table, Better-Auth's included. Random, at least 128 bits. Never sequential, content-derived or composite. `Reaction` has a random ID plus a unique `(itemId, userId, emoji)`. |
| Time | Stored as UTC `DATETIME(3)`, sent as an ISO-8601 `DateTime` scalar. Relative formatting is client-only. |
| Viewer | The GraphQL context carries one `viewer` (id, role) per request. Data and policy functions take it first. |
| Transactions | `data.tx(fn)` for every multi-row write: accept, unfriend, settings save, set-private, multi-List add, onboarding. |
| Errors and toasts | AD-9. Client toasts go through one `showToast()` with `role: 'status'` (build-notes › Toasts). |
| Validation | Shared validators. The client checks on blur and submit. The server re-checks after the predicate and returns `userErrors`. |
| Theming | One Mantine theme module implements DESIGN.md per build-notes › Theming and Colour mapping. Components use `--sl-*` role variables, never raw hex. |
| Motion | CSS only. Unmount on timers, never on `transitionend`. One global reduced-motion rule (build-notes). |
| Logging | One Pino child per request, with a request ID. Never log user content, passwords or tokens. |
| Format and lint | Oxfmt + Oxlint. Boundary, `dangerouslySetInnerHTML` and metascraper-import rules are errors. The Relay compiler validates GraphQL documents. |

## Stack

The pnpm catalog records each npm row as a `~` (patch-only) range at the latest patch; rows marked exact are pinned exactly. `pnpm-lock.yaml` fixes what is installed.

| Name | Version |
| --- | --- |
| Node.js | 26 LTS |
| pnpm | 12.29 |
| TypeScript | 7.0 |
| React | 19.3 |
| Vite + @vitejs/plugin-react | 8.4 / 6.3 |
| vite-plugin-relay | 2.2 |
| react-relay / relay-compiler | 21.0 |
| @tanstack/react-router / router-plugin (file-based) | 1.171 / 1.170 |
| Mantine (core, notifications) | 9.9 |
| vite-plugin-pwa (Workbox 7.4) | 2.0 |
| Hono / @hono/node-server | 5.0 / 2.1 |
| graphql-yoga / plugin-csrf-prevention | 6.2 / 4.2 |
| graphql-armor (Yoga plugins) | current at scaffold, pinned |
| @graphql-codegen/cli / typescript-resolvers | 8.0 / 7.0 |
| graphql-relay | 0.11 |
| better-auth (username + admin plugins) | 1.7 |
| prisma / @prisma/client / @prisma/adapter-mariadb | 7.10.1 exact (not 8) |
| MariaDB | 12.3 LTS |
| guarded-fetch | 0.3.0 exact |
| metascraper + metascraper-title + metascraper-image | 6.0 |
| sharp | 0.35 |
| Pino | 10.4 |
| Vitest + React Testing Library | 5.1 |
| Playwright | 1.66 |
| Oxlint / Oxfmt | 1.98 / 0.83 |

## Structural Seed

```text
apps/
  web/src/
    routes/          # TanStack file routes; loaders call loadQuery
    features/        # lists, items, add-item, friends, profile, account, admin, share, auth
                     #   each with mutations/<name>.ts (one updater per mutation)
    relay/           # environment factory, network layer (viewerId / UNAUTHENTICATED)
    theme/           # Mantine theme, cssVariablesResolver, global CSS
    ui/              # presentational components, showToast
  server/src/
    core/            # config, logger, clock, ids, clientIp, errors
    http/            # Hono app, auth allowlist, graphql guard, secureHeaders, SPA, /media, /healthz
    graphql/         # Yoga + plugins, node registry, thin resolvers, codegen output
    services/        # domain writes, account, admin, invites, media authorization
    policy/          # builders, item scopes, fields.ts, predicates
    data/            # sole Prisma importer: views, scoped reads, tx()
      system/        # viewer-less: onboarding, inviteIsValid, admin, sweep reads
    auth/            # Better-Auth config, invite plugin, hooks, signupContext, verifyPassword
    previews/        # ensurePreview, metascraper, sweep
    fetch/           # safeFetch
    media/           # MEDIA_DIR read/write
    cli/             # migrate, create-admin
  server/prisma/     # schema.prisma (incl. Better-Auth tables), migrations with hand-edited CHECK
packages/
  shared/
    schema/          # *.graphql
    src/             # rules, validators, parseShare, previewKey, reactionGroups, safeRedirect
    mutation-effects.md
docker/              # Dockerfile, dev/test MariaDB compose
```

```mermaid
erDiagram
  User ||--o{ List : owns
  User |o--o{ Item : authors
  List ||--o{ Item : contains
  List ||--o{ ListAccess : "access list"
  User ||--o{ ListAccess : "is on"
  User ||--o{ Friendship : "userA / userB"
  User ||--o{ FriendRequest : "pair / from"
  Item ||--o{ Reaction : has
  User ||--o{ Reaction : leaves
  LinkPreview |o..o{ Item : "urlHash = linkUrlHash"
  User ||--o{ Invite : creates
  List |o--o{ User : "homeList"
  List |o--o{ User : "lastAddedList"
  List |o--o{ User : "firstList"
  User |o--o{ User : "invitedBy"
```

```mermaid
flowchart LR
  B[Browser / installed PWA] -- HTTPS --> T[Traefik: TLS]
  T -- HTTP --> C["app container (Node 26)"]
  C --> DB[(MariaDB 12.3)]
  C --> V[/media volume/]
  C -- "safeFetch only" --> I((public internet))
  O[operator] -. "migrate / create-admin (same image)" .-> C
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| Accounts, sign-in, sessions (FR-3 to FR-5, NFR-3, NFR-4, NFR-9) | `auth`, `services/account`, `web/features/auth,account` | AD-11, AD-13, AD-8 |
| Admin (FR-1, FR-2, FR-6, FR-13, FR-39) | `services/admin`, `data/system/admin`, `cli`, `web/features/admin` | AD-12, AD-13, AD-7, AD-9 |
| Profiles and Friends (FR-7 to FR-12) | `services`, `policy`, `data`, `web/features/friends,profile` | AD-2, AD-6, AD-9, AD-10 |
| Lists, Visibility, access list (FR-14 to FR-19) | `services`, `policy`, `data`, `web/features/lists` | AD-2, AD-3, AD-5, AD-6, AD-7 |
| Items, links (FR-20, FR-21, FR-24, FR-25) | `services`, `policy`, `data`, `web/features/items,add-item` | AD-2, AD-8, AD-9, AD-15 |
| Read, Done, Archived, reactions (FR-26 to FR-30) | `policy`, `services`, `web/features/items` | AD-3, AD-4, AD-5, AD-10 |
| Previews and autofill (FR-22, FR-23) | `previews`, `fetch`, `media`, `services/media` | AD-14 |
| Add Item flow (FR-31 to FR-33) | `web/features/add-item`, `web/relay` | AD-10, AD-9 |
| PWA, share target, browsers (FR-34 to FR-36) | `apps/web`, `web/features/share` | AD-10, AD-8, AD-16 |
| Home page (FR-37, FR-38) | `Viewer.homeList`, `/` route | AD-6, AD-7, AD-10 |
| Headers, deployment, ops (NFR-5, NFR-10) | `http`, `docker/`, CI | AD-15, AD-16 |
| Authz verification (NFR-1, NFR-2) | server test suites | AD-17 |

## Open Items — verify at scaffold

The required outcome is fixed. Only the mechanism may change, and each of these is settled by the first story that touches it.

| Item | Required outcome |
| --- | --- |
| Better-Auth transactional sign-up (AD-13) | The standing sign-up tests pass. If the adapter can't share the transaction, mark the Invite `claimedAt` and delete it in `create.after`, and release claims older than 5 minutes that have no User. |
| `CHECK` alongside cascading foreign keys on MariaDB 12.3 (AD-6) | The constraint test passes, or the pair order is enforced in `data/friendship` with a unique index plus a test. |
| `guarded-fetch` body and deadline handling (AD-14) | The SSRF suite's size and time cases pass. |
| Relay + `vite-plugin-relay` + Vitest wiring, and TanStack preloading with `loadQuery` | The scaffold builds, its tests run, and refs are disposed. |
| Prisma 7 + `sharp` memory on 1 vCPU / 1.5 GB (NFR-10) | The idle and peak resident set size, measured at scaffold, fits beside the other apps on the server. |
| Oxfmt on `.graphql` files | Formats natively, or `.graphql` is excluded from Oxfmt. |

## Deferred

| Item | Why it can wait |
| --- | --- |
| Live updates / subscriptions | NFR-11. Yoga supports subscriptions, and nothing here precludes them. |
| Passkeys, magic links | PRD non-goals. They would be Better-Auth plugins added to the AD-11 allowlist. |
| Telegram bot, iOS Shortcut | PRD §7.2. A new client of the same services. |
| Media uploads on Items | Addendum. Would reuse `media/` and AD-14's serving rules. |
| Pagination | Lists are small. Items are already connections. |
| Per-account sign-in lockout | Per-IP limits meet FR-4 for this group. |
| CI vendor, registry, update bot | AD-16 fixes what CI runs. Where it runs doesn't matter for consistency. |
| Per-user Read state | Only if "share Read status" (parked) returns. |
