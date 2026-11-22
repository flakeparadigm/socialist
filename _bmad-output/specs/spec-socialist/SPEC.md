---
id: SPEC-socialist
companions:
  - glossary.md
  - requirements.md
  - scope-tiers.md
  - ../../planning-artifacts/architecture/architecture-socialist-2026-11-22/ARCHITECTURE-SPINE.md
  - ../../planning-artifacts/ux-designs/ux-socialist-2026-11-21/EXPERIENCE.md
  - ../../planning-artifacts/ux-designs/ux-socialist-2026-11-21/DESIGN.md
  - ../../planning-artifacts/ux-designs/ux-socialist-2026-11-21/build-notes.md
sources:
  - ../../planning-artifacts/briefs/brief-socialist-2026-10-18/brief.md
  - ../../planning-artifacts/briefs/brief-socialist-2026-10-18/addendum.md
  - ../../planning-artifacts/prds/prd-socialist-2026-10-18/prd.md
  - ../../planning-artifacts/prds/prd-socialist-2026-10-18/addendum.md
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate. Source documents listed in frontmatter are for traceability — consult them only if you need narrative rationale or prose color this contract intentionally omits.

# SociaList v1

## Why

A pain and a vision. Friends send each other links across many chat apps, and the links get lost in conversation, with no single place to find them, no light way to acknowledge them, and no way to tell what has already been seen. SociaList is a small, self-hosted, invite-only web app where friends add things (a link or a line of text) to each other's Lists, which work like an inbox crossed with a to-do list: the Owner sees what's new, reacts, marks Done and archives the rest. It is a hobby project for the builder and one friend group. It matters only if the friends actually use it, so ease of adding an Item comes first and the security of friends' data is the builder's top priority. Terms are defined in `glossary.md`. FR and NFR IDs refer to `requirements.md`.

## Capabilities

- **CAP-1**
  - **intent:** The first Admin is created outside the web app. The Admin creates, sees and deletes one-time Invite links, each with an optional description (FR-39, FR-1, FR-2).
  - **success:** Only the server command creates an Admin, and no app request creates or promotes one. An Invite works for one sign-up within 7 days and then vanishes from the Admin's list. Non-Admins cannot reach Invite management.
- **CAP-2**
  - **intent:** A person with a valid Invite link creates an account and starts out with a private List and a Friendship with the inviter (FR-3).
  - **success:** A sign-up with valid fields consumes the Invite and creates the User, a private List and the Friendship, then lands on that List. Expired, used, deleted and unknown Invites all return an identical 404. A failed sign-up leaves the Invite usable.
- **CAP-3**
  - **intent:** A User signs in with username and password, stays signed in while active, and can sign out. The app itself throttles password guessing (FR-4, NFR-3, NFR-9).
  - **success:** Every page except sign-in and sign-up requires a session. Inactivity expires the session after 30 days, and activity extends it. Repeated failures are throttled using the real client IP behind configured trusted proxies, and a spoofed `X-Forwarded-For` from an untrusted peer is ignored.
- **CAP-4**
  - **intent:** A User changes their own username, password and email (FR-5).
  - **success:** Changing the username or password requires the current password, and changing the email does not. The old username's profile URL returns 404. The email is visible only to the User and the Admin.
- **CAP-5**
  - **intent:** The Admin oversees Users: sees live per-User stats, resets a password, and deletes a User (FR-6, FR-13).
  - **success:** Stats reflect current data. A reset shows a random password once and revokes that User's sessions. Deleting a User removes their Lists, Friendships and requests, and keeps the Items they added to others' Lists under a "deleted user" author.
- **CAP-6**
  - **intent:** Users find each other by profile URL and become Friends through requests they can send, cancel, accept or decline. Either Friend can end the friendship (FR-7 to FR-12).
  - **success:** The profile shows Friend-only content only to Friends. The Friends page lists incoming requests, sent requests and Friends, and its nav link shows a badge for incoming requests. Unfriending removes each User from the other's access lists and Lists immediately, and Items already added stay.
- **CAP-7**
  - **intent:** A User creates, renames and deletes Lists and sees every List they own or can access in a lists index (FR-14 to FR-17).
  - **success:** New Lists are private, and having zero Lists is allowed. Deleting asks for confirmation and removes every Item for everyone. Index rows show the name and the Owner, plus Visibility and unread count on owned rows only.
- **CAP-8**
  - **intent:** The Owner sets a List's Visibility (private, shared-limited, shared-open) and its access list, chosen from the Owner's Friends. Viewers see exactly what their access allows (FR-18, FR-19).
  - **success:** Shared-limited viewers see only their own Items, and shared-open viewers see all unarchived Items. Switching to private clears the access list, and switching between the two shared levels keeps it. Changes apply at once. A List without access is indistinguishable from one that doesn't exist.
- **CAP-9**
  - **intent:** A User adds an Item (a required title and an optional link) to one or more Lists from a form one tap away on every screen, usable one-handed on a phone (FR-20, FR-21, FR-31 to FR-33).
  - **success:** The form pre-selects the current List, else the last List added to. Multi-List adds create independent copies. Links outside `http`, `https`, `mailto` and `tel` are rejected with a clear message. Post-save navigation follows FR-20, and the User's own new Item appears without a reload.
- **CAP-10**
  - **intent:** `http(s)` links show a title and image preview that the server fetches once, stores and serves itself. An empty title fills in from the linked page (FR-22, FR-23).
  - **success:** The viewer's browser never contacts the linked site. A failed or empty fetch shows a plain link with no error. The title field shows a loading state, and if no title is found it stays empty for the User to fill. The SSRF suite passes: private, loopback, metadata, IPv6-mapped, rebinding, redirect-to-private, size and time cases.
- **CAP-11**
  - **intent:** The author edits an Item. The author or the List's Owner deletes it (FR-24, FR-25).
  - **success:** Nobody else can edit, the Owner included. Nobody can edit while the Item is archived, and only the Owner can delete it then. Changing the link refreshes the preview. Edits never change Read, Done or Archived.
- **CAP-12**
  - **intent:** The Owner tracks Items as Read or Unread, Done or not, and Archived or not, and finds Archived Items in an archive view (FR-26 to FR-29).
  - **success:** Contributor-added Items start Unread, and Owner-added Items start Read. Done marks Read. Archive changes neither flag. Contributors see Done read-only and never see Read or Archived Items, and the server returns Read as null to them. Non-Owners get not-found on the archive view.
- **CAP-13**
  - **intent:** Anyone who can see an Item reacts with emojis from a fixed set and removes their own reactions (FR-30).
  - **success:** Each emoji can be used once per User per Item, and a User can add several different emojis. Every viewer sees per-emoji counts, and only the Owner sees who reacted.
- **CAP-14**
  - **intent:** SociaList installs as a PWA and, on Android Chrome, receives shared links from the phone's share menu (FR-34 to FR-36).
  - **success:** A share opens the Add Item form pre-filled per the FR-35 parsing rule, signing in first if needed. Every feature works on the current and previous major versions of Safari, Chrome and Firefox, except share-target submission.
- **CAP-15**
  - **intent:** A User chooses their post-sign-in home page: the lists index or one List (FR-37, FR-38).
  - **success:** The default is the lists index. Sign-in lands on the home page, and sign-up still lands on the first List. Losing the chosen List, through deletion or lost access, falls back to the lists index.

## Constraints

- Every read and write is authorized on the server. A missing resource and a forbidden one give a byte-identical not-found response. The only exceptions are username existence, email in use, and username taken at sign-up for holders of a valid Invite (NFR-1, NFR-2).
- A List is shown only to its Owner or to a Friend of the Owner on its access list. Friendship is re-checked at read time as a backstop (FR-12).
- Read status and Archived Items are for the Owner only. Nothing a Contributor receives, including order, counts, styling and payloads, may reveal Read (NFR-8, FR-26).
- No path in the app can create or grant the Admin role (FR-39).
- User and preview content is inert text that never executes. Links are limited to an allowlisted set of schemes (NFR-6, FR-21).
- Server-side fetches cannot reach the server itself or private networks, by address, by DNS or through redirects, and are capped in time and size (NFR-7).
- Ease of adding an Item outranks other UX goals. Never optimize for Item or reaction counts (SM-C1).
- Everything runs as a single self-hosted container on 1 vCPU and 1.5 GB for 10 to 20 Users, staying comfortable up to about 50. The deployer supplies the database, the TLS proxy and backups (NFR-10).
- HTTPS only, with strict security headers. No third-party analytics, trackers or runtime assets (NFR-5, NFR-8).
- Other Users' changes appear on page load. There is no live push (NFR-11).
- The Item model is a title plus an optional link, but it must not be hard-wired to link-or-text, because media may come later.
- Stack, module boundaries and invariants follow `ARCHITECTURE-SPINE.md` (AD-1 to AD-17). Behaviour follows `EXPERIENCE.md`, and visuals follow `DESIGN.md`.

## Non-goals

- Native apps. The PWA is the only mobile client.
- Anonymous submissions, signed-out viewing and open sign-up.
- Comments, stickers, sound, video, media uploads and item descriptions.
- Notifications of any kind (push, email or in-app feed), and live updates from other Users.
- Read-only List access. Contributors editing or archiving.
- Self-service password reset, account deletion and email sending.
- Passkeys and magic links.
- Save/bookmark.
- Offline use beyond installing the app.
- Backup and restore tooling.
- Telegram bot, iOS Shortcut and bookmarklet submission (parked, see `scope-tiers.md`).
- Sharing Read status with anyone other than the Owner.
- Scale or commercial use.

## Success signal

- Within the first month, most invited friends have added at least one Item (Admin stats, FR-6). The bar rises once this is met.
- The builder looks for links people sent in SociaList, not in chats.
- Adding from a phone takes a few taps: share-menu to saved Item on Android (UJ-1), and paste to saved Item on iPhone (UJ-2).

## Assumptions

- The architecture's "verify at scaffold" items have fixed outcomes. The first story that touches each one settles its mechanism without changing the spec.
- The journeys in `EXPERIENCE.md` (UJ-1 to UJ-12) are the canonical flows. The PRD narrative is not restated here.

## Open Questions

- If iPhone friends find copy-and-paste adding too slow (SM-3), which fallback ships first after v1: a Telegram bot (likeliest), an iOS Shortcut or a bookmarklet?
