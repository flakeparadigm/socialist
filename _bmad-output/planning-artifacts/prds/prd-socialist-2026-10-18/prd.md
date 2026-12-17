---
title: "PRD: Socialist"
status: final
created: 2026-10-18
updated: 2026-11-22
---

# PRD: Socialist

## 0. Document Purpose

This PRD defines v1 of Socialist for the builder, who will break it into epics and stories. It builds on the product brief and addendum in `_bmad-output/planning-artifacts/briefs/brief-socialist-2026-10-18/` and the tech-stack brainstorm in `_bmad-output/brainstorming/`; it does not repeat their content. Features are grouped in §4 with globally numbered FRs nested under them. Terms in §3 are used verbatim throughout. What is core and what can be cut first is in §7.1.

## 1. Vision

Socialist is a small, self-hosted web app where friends send things to each other's lists: a link, or just a line of text. Each person keeps one or more lists that work like a cross between an inbox and a to-do list. Friends add items, and the owner sees what's new, reacts, and clears the rest.

It exists because friends send links across many chat apps, and those links vanish into conversation. Socialist gives them one home that is easy to find and easy to clear. It is a hobby project for the builder and a circle of friends; it only matters if the friends actually use it, so ease of adding an item is the top priority.

## 2. Target User

### 2.1 Jobs To Be Done

- **As a list owner**, when friends send me things, I want them collected in one place I control, so I stop searching chats for links I half-remember.
- **As a list owner**, I want to tell new items from ones I've seen, mark what I've finished, and tuck away the rest, so my list stays a short to-do rather than a pile.
- **As a contributor**, I want to send a friend something in a few taps from my phone, so sharing is no more effort than texting it.
- **As the admin**, I want to invite friends and see who is on the system, so I can keep the group small and trusted.

### 2.2 Non-Users (v1)

- Anyone without an account. Every action in v1 requires being signed in, and nothing can be viewed signed out. Accounts come only from an invite link; there is no open sign-up.

### 2.3 Key User Journeys

- **UJ-1. Alice sends Bob a funny post from her Android phone.**
  - **Persona + context:** Alice and Bob have been swapping links all day. Alice is on her Android phone with the Socialist PWA installed and signed in; Bob owns the List she sends to.
  - **Entry state:** Alice is in the Bluesky app, looking at a post she thinks Bob will find hilarious. She and Bob are Friends, and she is on the access list of Bob's List.
  - **Path:**
    1. Alice taps Bluesky's share button and picks Socialist from the Android share menu.
    2. Socialist opens on the Add Item form with the link filled in and the List she last added to, Bob's, pre-selected. She checks that it is still the right one.
    3. A loading indicator on the title field shows while the preview loads; then the title fills itself in.
    4. She taps save. The form shows a loading state until the save completes.
    5. A success message appears and she is taken to Bob's List.
    6. Later, Bob opens Socialist and sees a new Unread Item on his List. He opens the List and sees the post's preview image, which is the whole joke.
    7. He marks the Item Read without following the link, then adds a 😹 reaction.
  - **Climax:** Alice sends the link in a few taps without leaving her phone's share menu, and Bob gets the joke in the List with no digging through chats.
  - **Resolution:** The Item sits in Bob's List as Read with Bob's 😹 reaction; Alice's view of Bob's List shows her Item.
  - **Edge case:** if no title can be found for the link, the title field stays empty and Alice types one before she can save.

- **UJ-2. Alice sends Bob a funny post from her iPhone.**
  - **Persona + context:** The same Alice, now on an iPhone, which has no share-menu support for Socialist. The PWA is installed and she is signed in.
  - **Entry state:** Alice is in the Bluesky app, looking at a post she thinks Bob will find hilarious. She and Bob are Friends, and she is on the access list of Bob's List.
  - **Path:**
    1. She copies the post's link from Bluesky instead of sharing it.
    2. She opens the Socialist app on her home screen and taps Add Item.
    3. The form opens with the List she last added to, Bob's, pre-selected. She pastes the link into the link field.
    4. A loading indicator shows on the title field while the preview loads, then the title fills itself in.
    5. She taps save, sees the loading state and a success message, and is taken to Bob's List.
  - **Climax:** The Item is saved after a handful of taps and one paste.
  - **Resolution:** Bob sees it as in UJ-1. Alice's version takes a few more steps than on Android, which is the gap the future Telegram bot would close.
  - **Edge case:** Alice pastes text that isn't an allowed link (FR-21), such as a link with another scheme. The form rejects it with a clear message.

## 3. Glossary

- **User** — A person with an account.
- **Admin** — A User whose account carries the admin flag, granting access to system-level controls (invite links, user list). In v1 this is only the app's builder.
- **Friends** — Two Users who have agreed to share with each other. Friendship is mutual and is required before either User can give the other access to a List. On a shared-open List, every User with access sees every Item, whether or not they are Friends with its author.
- **Friend request** — A request from one User to another to become Friends. Takes effect only when the recipient accepts.
- **Invite link** — A one-time-use, time-limited link that lets one person create an account. The only way to create an account in v1.
- **List** — A container of Items. Has one Owner, a Name, and a Visibility setting.
- **Owner** — The User with management rights over a List: edits its metadata (name, Visibility, access list) and manages Item states. Each List has exactly one Owner.
- **Contributor** — A User, other than the Owner, who has been given access to a List and may add Items to it. In v1 every User with access to a List is a Contributor; there is no read-only access.
- **Item** — The basic unit of sharing. Has a required Title and an optional Link. Belongs to one List and has one author.
- **Visibility** — A List-level setting that decides which Users other than the Owner can see and interact with the List: **private** (no one else), **shared-limited** (listed Users see only their own Items), or **shared-open** (listed Users see all Items). Both shared levels carry an access list of Users, chosen only from the Owner's Friends.
- **Access list** — The Users, chosen from the Owner's Friends, who have access to a shared List. Empty for a private List.
- **Read status** — Per-Item flag for the Owner: Read (viewed) or Unread (new). Helps the Owner tell new Items from seen ones.
- **Done status** — Per-Item flag set by the Owner: Done (completed any action the Item implies) or not done. Anyone who can see the Item can see it; only the Owner can change it.
- **Archived** — Per-Item state for the Owner that hides the Item from the List's default view while keeping it findable in the archive view. Only the Owner ever sees Archived Items.
- **Reaction** — One emoji a User leaves on an Item they can see.

## 4. Features

FR numbers are stable IDs, not reading order, so some appear out of sequence.

### 4.1 Accounts and Invites

**Description:** The Admin creates Invite links in the app and sends them to friends by whatever channel they like. A friend opens the link, sets a username, email and password, and lands on their first List. Users manage their own account details; the Admin handles password resets.

**Functional Requirements:**

#### FR-39: The first Admin is created outside the app
The first Admin account is created by a one-time command run on the server, separate from the web app's code. The web app has no way to create an Admin or to promote a User to Admin.

**Consequences (testable):**
- No page or request in the app can create or promote an Admin, even for an Admin.
- Until the command is run, sign-up is not possible, because there is no Admin to create an Invite link.

#### FR-1: Admin creates Invite links
The Admin can create an Invite link with an optional short text description (for example, who it is for).

**Consequences (testable):**
- The link works for one sign-up only and expires after 7 days.
- Only the Admin can create, view or delete Invite links.

#### FR-2: Admin manages Invite links
The Admin can see a list of all Invite links with their descriptions and status, and delete any of them.

**Consequences (testable):**
- A used Invite link is deleted automatically, so it no longer appears in the list.
- A deleted Invite link behaves exactly like one that never existed.

#### FR-3: Sign up with an Invite link
A person who opens a valid Invite link can create an account by choosing a username, email and password.

**Consequences (testable):**
- On success the system creates the account, creates a private List owned by the new User (an ordinary List, in every way the same as any the User creates later), makes the new User Friends with the Admin who created the Invite link, consumes the Invite link, and redirects to that List.
- An expired, used, deleted or unknown Invite link returns the same 404 response, so nothing reveals which case applies.
- Usernames are 1 to 32 characters of letters, numbers, `_` and `-`, and are unique ignoring case. Email is required.
- Passwords must be at least 10 characters. There are no other complexity rules.

#### FR-4: Sign in and out
A User can sign in with username and password and sign out. Every page and action except sign-in and sign-up requires being signed in.

**Consequences (testable):**
- Repeated failed sign-in attempts are slowed down or blocked so that passwords cannot be guessed quickly.
- The deployer can configure which reverse proxies are trusted, so the protection sees the real client address.

#### FR-5: Users manage their account
A User can change their username, password and email at any time.

**Consequences (testable):**
- Changing the username or the password requires the current password. Changing the email does not.
- Email is visible only to the User and the Admin. It is used by the Admin to contact the User; the app sends no email in v1.
- After a username change, the profile URL of the old username returns a 404 (accepted limitation).

#### FR-6: Admin views users and resets passwords
The Admin can see all Users, with these stats for each: total Items created, Items created in the last 30 days, and total Lists owned. The stats count current data, so Items or Lists that have since been deleted no longer count. The Admin can reset any User's password to a randomly generated value, shown once to the Admin to pass on to that User.

**Out of Scope:** self-service password reset, email-based reset.

#### FR-13: Admin deletes a User
The Admin can delete a User's account. Users cannot delete their own account in v1.

**Consequences (testable):**
- The deleted User's Friendships and Friend requests are removed.
- Items the User added to other Users' Lists stay, shown with a placeholder author such as "deleted user".
- Lists the User owned are deleted along with their Items.

### 4.2 Profiles and Friends

**Description:** Every User has a profile page at a stable URL they can share. What it shows depends on whether the viewer is Friends with that User. Friend requests and the Friends list live on one Friends page; there is no notifications system in v1.

**Functional Requirements:**

#### FR-7: Profile page
A signed-in User can open any User's profile page by its URL, which is keyed by the User's username.

**Consequences (testable):**
- If the viewer and the profile's User are not Friends, the page shows only the username and a button to send a Friend request.
- If they are Friends, the page shows the username, a button to remove the Friend, and a table of that User's Lists the viewer has access to.

#### FR-8: Send a Friend request
A User can send a Friend request from a non-Friend's profile page.

**Consequences (testable):**
- A User cannot send a second request to someone who already has a pending request from them.
- While a request from the viewer is pending, the button is replaced by one that cancels it (see FR-10).

#### FR-9: Friends page
A User can open a Friends page showing incoming Friend requests at the top, requests they have sent, and their Friends.

**Consequences (testable):**
- The navigation link to the Friends page shows a badge while there are new incoming requests.

#### FR-10: Cancel a sent Friend request
A User can cancel a Friend request they sent that is still pending, from the recipient's profile page or from the sent requests on the Friends page. The request is removed and the recipient no longer sees it.

#### FR-11: Accept or decline a Friend request
A User can accept or decline each incoming Friend request. Accepting makes the two Users Friends.

#### FR-12: Remove a Friend
A User can remove a Friend from the Friend's profile page, which ends the friendship for both Users.

**Consequences (testable):**
- Each User immediately loses access to the other's Lists, and each List disappears from the other's lists index.
- Each User is removed from the access list of every List owned by the other.
- Items already added stay on their List unchanged; Items belong to the List, not to the User who added them.
- As a backstop, the system never shows a List to a User who is not its Owner or a Friend of its Owner, even if a stale access-list entry exists.

### 4.3 Lists

**Description:** A List is a container of Items with one Owner. Users create as many Lists as they like, including none. Every List is the same kind of thing: the List created at sign-up is an ordinary List the Owner can rename or delete. The lists index shows every List the User owns or has access to, and the Owner of each List controls who else can see it.

**Functional Requirements:**

#### FR-14: Create a List
A User can create a List by giving it a name.

**Consequences (testable):**
- A new List has Visibility private.
- A User can have zero Lists.

#### FR-15: Rename a List
The Owner can rename a List.

#### FR-16: Delete a List
The Owner can delete a List after confirming.

**Consequences (testable):**
- Deleting asks for confirmation first.
- Deleting removes every Item on the List, whatever its Read, Done or Archived status, for everyone.

#### FR-17: Lists index
A User can open a lists index, a list of every List they own or have access to. The List name opens it.

**Consequences (testable):**
- Every row shows the List name and its Owner.
- Rows for Lists the User owns also show the List's Visibility and its number of Unread Items. Rows for other Users' Lists do not.

#### FR-18: Set a List's Visibility and access list
The Owner can open a permissions control on a List, choose private, shared-limited or shared-open, and add or remove Friends on the access list.

**Consequences (testable):**
- Only the Owner's Friends can be added to the access list.
- Switching a List to private removes every access list entry. Switching back to a shared level starts with an empty access list.
- Switching between the two shared levels keeps the access list.
- Saving applies the new settings to everyone immediately.

#### FR-19: View a List
A User can open a List they own or have access to and see the Items their access allows.

**Consequences (testable):**
- The Owner sees all unarchived Items (the archive view is in FR-29).
- With shared-limited, each User on the access list sees only the Items they added themselves.
- With shared-open, each User on the access list sees all unarchived Items (FR-29).
- A User with no access to a List gets the same response as for a List that does not exist.

### 4.4 Items

**Description:** An Item is a title with an optional link. A User adds one from a single Add Item action, choosing one or more Lists. Links get a rich preview where the site allows it, and an empty title can be filled in from the linked page. Items belong to their List, not to the person who added them.

**Functional Requirements:**

#### FR-20: Add an Item
A User can add an Item through an Add Item action, available throughout the app, that opens a form with a choice of Lists, a required title and an optional link.

**Consequences (testable):**
- The choice of Lists offers every List the User owns or is on the access list of.
- Selecting several Lists creates a separate Item in each. The copies have no connection: editing or deleting one does not affect the others.
- An Item records who added it and when. Users who can see the Item can see both.
- An Item with no link is a text-only Item: a title and nothing else. There is no description field in v1.
- While the save is in progress the form shows a loading state. When it succeeds, a success message appears (realizes UJ-1, UJ-2). Afterwards:
  - If one List was selected, the User is taken to that List.
  - If several Lists were selected, the User stays on the current page.
  - If the form was opened outside the app's pages (for example from the share menu) and several Lists were selected, the User lands on the lists index.

#### FR-21: Link rules
An Item's link must use one of an allowed set of schemes: `http:`, `https:`, `mailto:` and `tel:`.

**Consequences (testable):**
- A link with any other scheme (including `javascript:`, `data:` and `vbscript:`) is rejected with a clear message.
- The allowed set is a short list that can be extended later.
- Links are shown as followable links in the List.

#### FR-22: Link preview
For an Item whose link is `http:` or `https:`, the system fetches the linked page's title and image and shows them with the Item.

**Consequences (testable):**
- If the fetch fails or the site offers no preview data, the Item shows as a plain link with its title, with no error shown to the User.
- Links with other schemes are never fetched.
- The system fetches each preview once and stores it, including the image, and shows it from its own storage. A User's browser never contacts the linked site to load a preview, so the linked site learns nothing about who views a List, and the app avoids many slow third-party requests and rate limits.
- Previews are not fetched again each time a List is viewed.
- The fetch cannot be used to reach the server itself or any private network: not by address (`localhost`, private IP ranges) and not by a domain name that points to such an address. `[NOTE FOR PM: the approach needs more investigation before building, see §9]`

#### FR-23: Auto-fill title
When a User enters an `http:` or `https:` link and leaves the title empty, the system fills the title from the linked page's title. The User can change it before saving.

**Consequences (testable):**
- While the page title is being looked up, the title field shows a loading indicator.
- If no title can be found, the field stays empty and the User must type one. Realizes UJ-1.

#### FR-24: Edit an Item
The User who added an Item can change its title and link, except while it is archived (FR-29).

**Consequences (testable):**
- Changing the link refreshes the preview.
- Nobody else, including the List's Owner, can edit the Item.

#### FR-25: Delete an Item
The User who added an Item, or the Owner of its List, can delete it. While it is archived, only the Owner can (FR-29).

### 4.5 Item States and Reactions

**Description:** The Owner of a List keeps track of what they have looked at, finished and put away. Read is private to the Owner: Contributors never see it. Archived Items are hidden from everyone but the Owner, who sees them only in the archive view. Done is visible to anyone who can see the Item, but only the Owner can change it. The states are mostly independent: an Item can be any combination of Read or Unread, Done or not done, Archived or not. The one link: marking an Item Done also marks it Read. Anyone who can see an Item can react to it with a small set of emojis.

**Functional Requirements:**

#### FR-26: Unread indicator and Read status
The Owner sees an Unread indicator on every Unread Item in a List.

**Consequences (testable):**
- An Item added by a Contributor starts Unread; an Item added by the Owner starts Read.
- The Owner marks an Item Read by selecting its Unread indicator, by following its link, by marking it Done (FR-27), or from the Item menu (FR-28).
- A text-only Item can be marked Read only through the indicator, the Item menu, or by marking it Done.
- Contributors never see Read status or the Unread indicator.
- The server returns Read status as null to anyone but the Owner, so nothing a Contributor sees (Item order, the lists-index name, unread count or row order) can reveal it (NFR-8).
- Editing an Item never changes its Read, Done or Archived state.

#### FR-27: Mark Done
The Owner can toggle an Item between Done and not done with a check control on the Item.

**Consequences (testable):**
- Marking an Unread Item Done also marks it Read. Marking an Item not done leaves its Read status unchanged.
- Contributors see the same Done control in its current state but cannot change it; the server rejects a Done change from anyone but the Owner (NFR-1).

#### FR-28: Item menu: mark Read or Unread, archive, unarchive
The Owner has an Item menu with these options: mark Read (when the Item is Unread), mark Unread (when the Item is Read), archive (when it is not archived) and unarchive (when it is archived).

#### FR-29: Archive view
The Owner's default view of a List hides Archived Items. An archived items button opens a view of all Archived Items on that List.

**Consequences (testable):**
- Archiving does not change Read or Done status.
- An Archived Item that is Unread still counts toward the Unread count in the lists index. Better handling can come later if needed.
- Contributors never see Archived Items: they are hidden from the List for everyone but the Owner, and only the Owner can open the archive view. Anyone else gets the not-found response (NFR-2).
- While an Item is archived, only the Owner can see or act on it, and nobody can edit it, the Owner included, until it is unarchived (FR-24). An author who isn't the Owner can't see or delete it (FR-25).

#### FR-30: React to an Item
Any User who can see an Item can add a reaction to it from a fixed set of emojis, and can remove their own reaction.

**Consequences (testable):**
- The set of emojis is defined in the app and can be changed in a later release.
- Each User can use each emoji once per Item and can use several different emojis.
- Everyone who can see the Item sees how many reactions each emoji has. Only the Owner of the List also sees which Users left each one.

### 4.6 Add Item Flow

**Description:** Ease of adding an Item decides whether friends use Socialist at all, so the Add Item action gets its own feature. This builds on FR-20, which defines the form and what is saved.

**Functional Requirements:**

#### FR-31: Add Item is one tap away
The Add Item action is reachable in one tap from every screen, and the form can be used one-handed on a phone.

**Consequences (testable):**
- A visible Add Item control is present on every signed-in screen and opens the form in one tap.
- On a phone-sized screen the form fits without sideways scrolling, and its controls can be reached with one thumb.

#### FR-32: Add Item remembers context
The Add Item form pre-selects a List from the current context.

**Consequences (testable):**
- If the User is viewing a List they can add to, that List is pre-selected.
- Otherwise the List the User last added to and still has access to is pre-selected. If there is none, no List is pre-selected. After adding to several Lists at once, the first List selected counts as the one last added to.
- The User can still change the selection, including selecting several Lists.
- If the User has no List to add to, the form shows a "no lists available" message.

#### FR-33: New Items appear without a reload
When a User's Item is saved successfully, any view on screen that should show it updates at once, without a page reload.

**Out of Scope:** live updates caused by other Users' actions. Those appear on the next page load.

### 4.7 PWA

**Description:** Mobile support is a PWA only; there are no native apps. Where a phone's browser supports it, Socialist appears in the phone's share menu, so a friend can send a link without opening the app first.

**Functional Requirements:**

#### FR-34: Installable PWA
The app is an installable PWA, so a User can add it to their phone's home screen.

#### FR-35: Share target
The PWA declares itself a share target that accepts a title, text and URL, on the platforms that support it (currently Chrome on Android).

**Consequences (testable):**
- Sharing a link to Socialist from the phone's share menu opens the Add Item form with the title and link filled in, and the List pre-selected per FR-32.
- If the User is not signed in, they sign in first and then land on the filled-in form.
- Platforms without share target support are unaffected: adding an Item works in the app as usual.
- The link is the first http or https URL in the shared URL field or, if there is none, in the shared text. Text left over goes into the Title when the shared title is empty. With no URL anywhere, the link stays empty and the shared text goes into the Title. (Clarified with the UX spec: many Android apps put the URL inside the text and leave the URL field empty.)

#### FR-36: Supported browsers
The app is usable, with every feature in this PRD working, in the current and previous major versions of Safari (iOS, macOS), Chrome (Android, desktop) and Firefox (Android, desktop). Share-menu submission is the one exception, available only where FR-35 says.

**Out of Scope:** offline use beyond installing the app.

### 4.8 Home Page

**Description:** The page a User lands on after signing in is their home page. Each User chooses it.

**Functional Requirements:**

#### FR-37: Choose a home page
A User can choose their home page on their account management page: either the lists index or any one List they have access to.

**Consequences (testable):**
- The default is the lists index.
- Signing in takes the User to their home page. Sign-up still ends on the new User's first List (FR-3).

#### FR-38: Home page fallback
If the chosen List is deleted, or the User loses access to it, the home page becomes the lists index.

## 5. Cross-Cutting Requirements

These apply to the whole system. Friends' data security is the builder's top priority.

### 5.1 Security and Privacy

- **NFR-1: Access control is enforced on the server.** Every read and write of a List, Item, reaction or profile is checked against the signed-in User's access on the server, never only hidden in the interface. A User never sees a List whose Owner is not them or their Friend (FR-12, FR-19).
- **NFR-2: One response for "not found" and "not allowed".** Unknown or inaccessible Lists, Items, reactions, Friend requests and Invite links give the same response, so nothing reveals what exists (FR-3, FR-19). The accepted exceptions:
  - Profiles: a signed-in User can tell whether a username exists, which is normal for profile URLs and reveals only a username (FR-7).
  - Sign-up: someone holding a valid Invite link can tell that a username or email is already taken (FR-3).
  - Email change: a User can tell that an email is already in use by another account (FR-5).
- **NFR-3: Sign-in protection.** Repeated failed sign-ins are slowed or blocked by the app itself, not left to the reverse proxy (FR-4).
- **NFR-4: Passwords are stored safely.** Passwords are stored only as salted hashes made with a slow password-hashing algorithm, and never appear in logs. The one exception is an Admin-reset password, shown once to the Admin (FR-6).
- **NFR-5: Encrypted connections only.** The app is served over HTTPS and sends standard security headers.
- **NFR-6: User content cannot run code.** Titles, usernames, List names, and anything taken from a linked page are treated as untrusted text and can never execute in another User's browser (FR-21, FR-22).
- **NFR-7: Outbound fetches are contained.** Preview fetching cannot reach private networks (FR-22), and has time and size limits.
- **NFR-8: Private by default.** New Lists are private. Email addresses are visible only to the User and the Admin. Read status and Archived Items are visible only to the Owner, and the server returns Read status as null to anyone else (FR-26, FR-29); Done is visible to anyone who can see the Item, and only the Owner can change it. There are no third-party analytics or trackers.
- **NFR-9: Sessions.** A User is signed out after 30 days of inactivity. Any page load or request to the server keeps the session alive, so a regular User stays signed in indefinitely and is not asked for a password each time they add an Item. A User can sign out at any time.

### 5.2 Capacity and Operations

- **NFR-10: Small footprint.** The app runs as a single container on a server with 1 vCPU and 1.5 GB of memory. The expected group is 10 to 20 Users; it should stay comfortable up to about 50.
- **NFR-11: Updates on load.** Changes made by other Users appear when a page loads; there is no live push in v1.
- **Not required:** backup and restore belong to whoever runs the database, not to the app.

## 6. Non-Goals

Not building in v1. Any of these can be reconsidered in a later version.

- **No native apps.** The PWA is the only mobile support.
- **No anonymous submissions.** Every Item has a signed-in author, and nothing can be viewed signed out.
- **No open sign-up.** Accounts come only from Invite links.
- **No comments, stickers, sound or video.** Items are a title and an optional link.
- **No notifications system.** Friend requests appear on the Friends page; there is no push, email or in-app notification feed.
- **No live updates from other Users.** Other people's changes appear on page load.
- **No read-only List access.** Everyone with access to a List can add Items.
- **No self-service password reset or account deletion.** The Admin handles both.
- **No passkeys.** Sign-in is by password in v1; passkeys are planned for a later version.
- **No save/bookmark.** Parked; see `addendum.md`.
- **No offline use** beyond installing the app.
- **No backup or restore tooling.** That belongs to whoever runs the database.
- **Not a scalable or commercial product.** It is a hobby project for a circle of friends.

## 7. MVP Scope

### 7.1 In Scope

Everything below is in v1. If time runs short, cut from the bottom of the list first.

- **Core, do not cut:**
  - Invite-only accounts, sign-in, account management and Admin tools (§4.1)
  - Friends, adding a Friend, and removing one (FR-8 to FR-12)
  - Lists, with private and shared-open Visibility (FR-14 to FR-19)
  - Items with a title and optional link, and the Add Item flow (FR-20, FR-21, FR-24, FR-25, §4.6)
  - Installable PWA, and supported browsers (FR-34, FR-36)
- **Cut in the worst case:**
  - Read, Done and Archived states (FR-26 to FR-29)
  - The profile page (FR-7). A text box on the Friends page for adding a Friend by username would do instead.
- **Cut later:**
  - Shared-limited Visibility, the second shared level within FR-18 and FR-19
  - Link previews and auto-filled titles (FR-22, FR-23)
  - Share-menu submission (FR-35)
- **Cut first:**
  - Reactions (FR-30)
  - Home page choice (FR-37, FR-38)

### 7.2 Out of Scope for MVP

- Everything in §6.
- Telegram bot, iOS Shortcuts or bookmarklet submission: the likely first addition for friends whose phones lack share target support. `[NOTE FOR PM: this is the main fix if iPhone friends find adding too slow]`
- Sharing Read status with other Users.
- Loosening permissions, such as Contributors editing or archiving.

## 8. Success Metrics

- **SM-1:** Within the first month, most of the friends the builder invites have added at least one Item. Validates FR-3, FR-20. The bar goes up once this is met.
- **SM-2:** The builder goes to Socialist, not to chats, to find links people sent. Validates FR-17, FR-19.
- **SM-3:** Adding an Item from a phone feels quick: a few taps with no friction. Validates FR-31, FR-32, FR-35.
- **SM-C1 (counter-metric):** Do not optimize for Item counts or reaction counts. Socialist is a convenience, not a scoreboard, and pressure to send more would work against SM-3. Counterbalances SM-1.

Measuring these is informal: the builder's own use and what friends say. The Admin's per-User stats (FR-6) give a rough view of SM-1.

## 9. Open Questions

1. **Sign-in protection (FR-4, NFR-3).** Confirm that the chosen auth library's rate limiting meets FR-4 and works behind a configurable trusted proxy. Architecture to verify.
2. **Preview fetching safety (FR-22).** How to stop the server fetching private-network addresses, including through domain names that point to them or change after being checked, and whether an existing library or service already solves it. Needs investigation before building.
3. **Preview cache (FR-22).** Storage limits, image handling and refresh policy. Architecture decision; see `addendum.md`.
4. **Share-menu coverage.** Only Chrome on Android is supported for share-menu submission. If iPhone friends find adding too slow, what comes next? See §7.2.

**Assumptions:** none open. Every `[ASSUMPTION]` raised during drafting was confirmed or resolved.
