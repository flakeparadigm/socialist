---
name: SociaList
description: 'Behaviour spec for the SociaList PWA: information architecture, voice, component and state patterns, motion, accessibility and key flows, as the delta from Mantine defaults.'
status: final
updated: 2026-11-22
sources:
  - ../../prds/prd-socialist-2026-10-18/prd.md
  - ../../prds/prd-socialist-2026-10-18/addendum.md
  - ./DESIGN.md
---

# SociaList — Experience Spine

Product content (glossary, FRs, NFRs, scope) lives in the PRD and is referenced by ID, not restated. Glossary terms (User, Admin, Friends, Friend request, Invite link, List, Owner, Contributor, Item, Visibility, Access list, Read status, Done status, Archived, Reaction) are used verbatim. "Private / Shared-limited / Shared-open" is the UI display form of the glossary's lowercase Visibility levels. One name per component in both spines: Item card, List card, Reaction chip.

| PRD term | Name in the spines |
|---|---|
| "Socialist" | SociaList (the display form) |
| "Add Item form" | Add Item modal |
| "Unread indicator" | unread dot |
| "archive view" / "archived items button" (FR-29) | Archived items page / link |
| "Item menu" (FR-28) | Item ⋮ |

Key screens (final spec, phone + desktop, light + dark; each `.html` has a `.png` beside it): [lists index](mockups/key-lists-index.html) (Owner and contributed rows, M1 empty, loading); [List page](mockups/key-list-page.html) (Owner vs Contributor view, Item ⋮, who-reacted, Undo toast); [Add Item modal](mockups/key-add-item.html) (preview loading/loaded, scheme error, desktop loading submit, M7, S1 toast); [Friends + Profile](mockups/key-friends-profile.html) (Requests/Sent/Friends, Profile variants, Remove friend dialog, M5); [List settings + delete](mockups/key-list-settings.html) (Visibility levels, Private warning, no-Friends state, List ⋮, Delete list dialog). Spine-only (no mock): Sign in, Sign up, Shared 404, New list modal, Archived items, Account, Admin.

Visual references: [`mockups/depth-directions-3.html`](mockups/depth-directions-3.html) (depth study; superseded in detail by the key screens), [`mockups/color-themes-4.html`](mockups/color-themes-4.html) (unread card states, reactions, toast; flush layout and font sizes superseded, see DESIGN.md), and wireframes in `imports/` (layout only): [`List index.png`](imports/List%20index.png) (lists index), [`List page.png`](imports/List%20page.png) (List page), [`Friends.png`](imports/Friends.png) (Friends), [`User profile.png`](imports/User%20profile.png) (Profile). Implementation guidance (Mantine wiring, Relay, service worker, CSS and event mechanics): [`build-notes.md`](build-notes.md), not a decision source. **The spines win on any conflict with a mock, wireframe, import or build note.**

## Foundation

- **Form factor:** responsive web **PWA** (FR-34). **Mobile is the primary use case**; desktop must also work. One codebase, Mantine responsive primitives.
- **UI system:** **Mantine** (version: build-notes.md › Versions). This spine specifies only the behavioural delta from Mantine defaults. `DESIGN.md` is the visual identity reference; tokens are cited by path in braces, for example `{components.card}` (the `path.to.token` form).
- **Stakes:** hobby, self-hosted, one friend group (~10–20 Users, NFR-10).
- **Colour scheme:** follows the device (`prefers-color-scheme`); no in-app toggle in v1.
- **Data freshness:** other Users' changes appear on load (NFR-11); a User's own new Items appear at once (FR-33), inserted at the top of any loaded List. The server owns every sort order. The List page and lists index fetch fresh data on every visit (skeleton every time), so each load shows the true order. After mark Read/Unread, Done or a new Item, cards stay put until the next load or navigation, so rows never jump under the pointer; the lists-index unread badge refreshes on load.
- **Read privacy:** Contributors never get a Read signal, visual or announced; the server sends Read status only to the List's Owner, so no Contributor view can show or leak it: no dot, wash, stripe, bold name, badge, "Unread" label or Read-based order (NFR-8, FR-26). Missing Read status means "no signal", never "Unread", and a Contributor's own actions never invent one. Signing in or out never shows the previous User's data, and List data is never served from an offline cache. This is the one statement of the rule; other sections refer here (build: build-notes.md › Data & privacy).

## Information Architecture

Component Patterns gives each surface's fields, ordering, variants and behaviour.

| Surface | Reached from | Purpose |
|---|---|---|
| Sign in | Any URL while signed out; session expiry (NFR-9) | Sign in; after sign-in → home page (FR-37) or the original destination (FR-35). |
| Sign up from invite | Invite link (FR-3) | Create an account; success → the new User's first List. |
| Shared 404 | Unknown or inaccessible List, Item, Invite link or old profile URL; a deleted List open in another User's tab, on its next load; a non-Owner on an Archived items URL; a non-Admin on the Admin URL (NFR-2, FR-3, FR-5) | The one page for every not-found / not-allowed case: illustration and the M9 line, with a link to Sign in (signed out) or the lists index (signed in). |
| Lists index | Top bar "Lists"; default home page | Every List the User can access, as List cards (FR-17), plus "+ New list". |
| New list modal | Lists index "+ New list" | Create a List (FR-14). |
| List page | Lists index row; home page; Add Item success | One List: page header and its Item cards in sort order (State Patterns); Archived Items hidden (FR-29). |
| Archived items page | List ⋮ → "Archived items" (FR-29); **Owner only** | The Owner's Archived Items for one List. |
| List settings modal | List ⋮ / lists-index row ⋮ → "List settings" | Name, Visibility and access list (FR-15, FR-18). |
| Add Item modal | Top bar "Add item" on every signed-in screen (FR-31); empty-List CTA | Add an Item to one or more Lists. |
| Share route | Android share menu (FR-35) | Opens the Add Item modal filled from the share. |
| Friends | Top bar "Friends" (badge while incoming requests are pending, FR-9) | Incoming and sent Friend requests, and the User's Friends. |
| Profile | Any rendered user name; URL keyed by username (FR-7) | One User, in one of four variants (below). |
| Account | Avatar menu → "Account" | The User's username, email, password and home page (FR-5, FR-37). |
| Admin | Top bar "Admin" (Admin only) | One page with two **stacked** sections (no tabs): Invite links (FR-1, FR-2) and Users (FR-6). |

**Profile variants.**

| Viewer is | Profile shows |
|---|---|
| Non-Friend | Username + a labelled **"Send friend request"** button (primary), which becomes **"Cancel request"** (outline). |
| Non-Friend who has already sent the viewer a request | **Accept** / **Decline**, the same controls as Friends › Requests. |
| Friend | Username, a header ⋮ with "Remove friend" (confirmation dialog), and a card stack (List cards) of their Lists the viewer can access (satisfies FR-7's "table"). |
| Self | Same layout as a Friend's, listing all the User's own Lists; no friend controls, no ⋮. |

**Navigation model.** One top bar on every size: wordmark · Lists · Friends · Admin (Admin only; non-Admins see two nav items) · Add item · avatar. No bottom bar, no drawer. Modals never stack. Every rendered user name (List Owner, Item author, Friends rows, Admin rows) links to that User's Profile. The wordmark links to the User's chosen home page (FR-37).

**⋮ and avatar menus (by role).** Menus hide options a User can't use; when none remain, the ⋮ is not rendered and **takes no space**: the content fills the width. Item ⋮ entries always keep this order: **Mark read/unread · Archive (or Unarchive) · Edit · Delete**.

| Menu | Owner | Item author (not Owner) | Owner who is also the author | Contributor, not author |
|---|---|---|---|---|
| List page header ⋮ / lists-index row ⋮ | Archived items · List settings · Delete | — (hidden) | — | — (hidden) |
| Item ⋮ (List page) [FR-28] | Mark read *or* Mark unread · Archive · Delete | Edit · Delete | Mark read/unread · Archive · Edit · Delete | — (hidden) |
| Item ⋮ (Archived items page) | Mark read/unread · Unarchive · Delete | n/a (Owner-only page) | Mark read/unread · Unarchive · Delete (no Edit while archived, FR-24) | n/a |

| Menu | Options |
|---|---|
| Avatar | Account · Sign out |
| Friends row ⋮ / Profile header ⋮ (Friend) | Remove friend (confirmation dialog, FR-12) |
| Admin Users row ⋮ | Reset password · Delete user |
| Admin Invite row | Copy (button) · Delete (confirmation dialog) |

## Voice and Tone

Silly and casual, emoji welcome, **never at the cost of clarity**: action labels say exactly what happens. Brand voice lives in `DESIGN.md` › Brand & Style.

**Deletes, declines and removals are the one exception to the silly voice:** plain and serious, no emoji. That covers delete dialogs and the toasts marked *(plain)* below. All other toasts and empty states stay playful; their approved copy follows.

| Do | Don't |
|---|---|
| "Sent to Bob 🎁" | "Item created successfully" |
| "Delete 'Alice's party'? All its Items will be removed for everyone." + a **"Delete list"** button | "OK" / "Yes" on a destructive dialog, or a joke |
| "Hmm, that username and password don't match. Try again?" | "Wrong password" (reveals which field) |
| "Whoa, that's a lot of tries! Take a breather and try again in a few minutes. 🙈" | "3 attempts left" |
| "Forgot your password? Give the Admin a nudge and they'll sort you out." | A "Forgot password" link that goes nowhere |
| "That link won't fly here. Try one starting with http, https, mailto or tel." | "Invalid input" |

Match the voice of the wording above. `{…}` marks a value filled in at runtime.

Toast rule: actions whose motion already shows the result get **no success toast**: mark Read/Unread, Done, reactions, Send/Cancel friend request (the button changes). A failure toast still appears for each of them.

### Success toasts

| # | Trigger | Copy |
|---|---|---|
| S1 | Add Item to someone else's List | "Sent to {Owner} 🎁" |
| S2 | Add Item to your own List | "Added to {List} 📝" |
| S3 | Add Item to several Lists | "Sent to {n} lists 🎁" |
| S4 | Edit Item | "All fixed up ✨" |
| S5 | Archive Item | "Tucked away 📦" + **Undo** |
| S6 | Unarchive Item | "Back on the list 🐒" |
| S7 | Delete Item *(plain)* | "Item deleted." |
| S8 | Create List | "Fresh list, ready to fill 🎉" |
| S9 | Save List settings | "List settings saved 👍" |
| S10 | Delete List *(plain)* | "List deleted." |
| S11 | Accept Friend request | "You and {name} are friends now! 🙌" |
| S12 | Decline Friend request *(plain)* | "Request declined." |
| S13 | Remove friend *(plain)* | "{name} is no longer your friend." |
| S14 | Save Account email | "Saved! Looking sharp 😼" |
| S15 | Change username | "Hello again, {username} 😎" |
| S16 | Change password | "Password changed. Locked up tight 🔐" |
| S17 | Change home page | "Home sweet home 🏠" |
| S18 | Create Invite link | "Invite ready! 🎟️" |
| S19 | Copy Invite link / new password | "Copied! Go share it around 🐒" |
| S20 | Delete Invite link *(plain)* | "Invite deleted." |
| S21 | Reset password | (no toast; the new password shows in the dialog) |
| S22 | Delete User *(plain)* | "User deleted." |

### Error toasts

Each says what failed, offers a retry and keeps it light. The UI has already reverted.

| # | Trigger | Copy |
|---|---|---|
| E1 | Mark Read / Unread | "Oops, couldn't change that. Try again?" |
| E2 | Done | "Oops, couldn't tick that off. Try again?" |
| E3 | Reaction | "Your reaction got lost on the way 🙀 Try again?" |
| E4 | Archive / Unarchive | "Oops, couldn't move that. Try again?" |
| E5 | Add / Edit Item (modal stays open, input kept) | "Hmm, that didn't send. Your item's still here, try again?" |
| E6 | Save settings / Account | "Hmm, that didn't save. Try again?" |
| E7 | Friend request / accept / decline | "Oops, that request got stuck. Try again?" |
| E8 | Any delete (including Remove friend, S13) *(plain)* | "Couldn't delete that. Try again." |
| E9 | Generic / network | "Something went sideways 🙀 Try again in a moment." |

### Empty states

This table is the single source for empty states: each has one short line and an optional CTA; most also get a medium illustration (generated SVG placeholder for now). The inline ones, M7 and M8, have none.

| # | Surface | Line | CTA | CTA action | Illustration idea |
|---|---|---|---|---|---|
| M1 | Lists index (no Lists; a User may have zero, FR-14) | "No lists yet! Make one and let the party begin." | Create your first list | Opens the New list modal | Monkey holding up a blank party banner |
| M2 | List, Owner, no Items | "Nothing here yet! Toss in your first item." | Add your first item | Opens Add Item with the List pre-selected | Cat peeking into an empty party bag |
| M3 | List, Contributor, the List shows no Items | "Nothing from you here yet. Send {Owner} something fun!" | Add an item | Opens Add Item with the List pre-selected | Same cat, holding out a wrapped present |
| M4 | Archived items | "Nothing tucked away yet." | — | — | Monkey napping on a closed box |
| M5 | Friends (all sections empty) | "No friends yet. They'll show up here." | — | — | Cat in a party hat, alone with one balloon |
| M6 | Profile, no accessible Lists | "No lists to peek at yet." | — | — | Monkey peeking through binoculars |
| M7 | Add Item modal, no Lists available (FR-32) | "No lists to add to yet." | Create a list | Closes Add Item and opens the New list modal | — (inline, no illustration) |
| M8 | Admin › Invite links, none | "No invites out right now." | Create invite | The section's Create invite (Admin invites) | — (inline) |
| M9 | Shared 404 | "Hmm, nothing here 🙈 It wandered off, or never existed." | Signed in: Back to your lists · Signed out: Sign in | Lists index · Sign in | 🙈-style monkey covering its eyes |

Never count at people: no "You sent 12 items this week!", no streaks, no reaction leaderboards (SM-C1).

## Component Patterns

Behavioural only. Visual specs live in `DESIGN.md` › Components.

| Component | Use | Behavioural rules |
|---|---|---|
| Top bar | Every screen | Sticky. Nav links show the current page (`aria-current`). Friends shows the request badge (the pending incoming-request count) while any incoming Friend request is pending. Signed-out pages (Sign in, Sign up, the signed-out 404) show the top bar with the wordmark only. |
| Add item button | Top bar | One tap opens the Add Item modal from any signed-in screen (FR-31). Icon-only on the smallest screens with accessible name "Add item". |
| Avatar | Top bar | Opens the avatar menu (Account, Sign out). Sign out needs no confirmation. |
| Sign in form | Sign in | Username, password, "Sign in", and a line saying to ask the Admin for a forgotten password. Failure and rate limit: Sign-in failure (State Patterns). |
| Sign up form | Sign up from invite | A generic heading, "You're invited to SociaList! 🎉" (no inviter name or other data while signed out), username, email, password, "Create account". Username rules show as a hint before typing (Form validation). |
| List card (lists index) | Lists index, Profile | The List **name** is the link; the card itself is not clickable (no nested interactives). Byline "By me" / "By {Owner}". **Owner rows:** the name is `{typography.list-title-unread}` when the List has Unread Items, with `{components.unread-badge}` showing the count (includes Unread archived Items, FR-29), plus the Visibility icon (tooltip and accessible name per level, `DESIGN.md` › Visibility icon) and ⋮. Other rows show the name and byline only (Read privacy, Foundation). |
| Page header | Every page | Off-card title, byline ("By me" / "By {Owner}", the name links to the Profile), Visibility icon (Owner) and page ⋮ (Owner). On the Archived items page a back link "← {List name}" sits above the title "Archived items" and returns to the List. |
| User name link | Bylines, meta lines, Friends and Admin rows | Links to that User's Profile (`{components.user-link}`). A deleted author renders as plain "deleted user" (`{components.user-link-deleted}`), not a link (FR-13). |
| Item card | List page, Archived items page | Contents vary by role (below). The card is not one big tap target; each control is separate. Meta line "Added by {name} · {time}"; on your own Items "Added by me" (matching "By me"). Time is relative: under 1m "now", then m / h / d up to 6d ("12m", "2d"), then a short date ("3 Mar"), with the year if not the current year. The exact timestamp goes in a `title`. |
| Unread dot + title line (Owner, Unread) | Item card | **Link Item:** the dot is a separate "Mark read" button (`{spacing.unread-dot-hit}` hit area); the title, URL line and preview are the same link, opening in a new tab. **Text-only Item:** the whole dot + title line is one "Mark read" button. Once Read: the dot is gone and a text-only title is plain text with no action. What marks Read: Interaction Primitives › Mark Read. |
| Item title (Contributor) | Item card | Never marks Read (Read privacy, Foundation). Link Items: title is the link. Text-only: plain text. |
| Done checkbox | Item card | **Owner:** toggles Done/not done (FR-27). Optimistic: the tick and flourish play at once; ticking also marks Read (Interaction Primitives › Mark Read). **Contributor:** the same box and tick, shown the same way in both states but not a control: default cursor, no hover, press or flourish; screen readers hear "Done" / "Not done" (Accessibility Floor). The Owner's Done changes appear on the Contributor's next load (NFR-11). |
| Link preview | Item card (http/https Items) | Shows stored title + image (FR-22). Missing preview → plain link, no error. Clicking follows the link (new tab). |
| Reaction chip | Item card (reaction row) | Shows only reactions the Item already has, as chips with counts, plus an "add reaction" button (FR-30). Tapping a chip toggles **your** reaction with that emoji. Your chips show `{components.reaction-chip-selected}`. |
| Reaction picker | Add-reaction button | Mantine Popover with the fixed set **😹 😻 🙀 😿 😼 😽 🙈 🙉 🙊** (native Unicode). Picking adds your reaction and closes; emoji you've already used show as selected and picking one removes it. Escape closes and returns focus to the button. |
| Who-reacted | Reaction chip, **Owner only** | Hover, long-press (touch) or keyboard focus → Tooltip listing names. A long-press tooltip stays open until the next tap anywhere or 3s, whichever comes first. A long-press never toggles the Owner's reaction and never opens the browser's text-selection or context menu (build: build-notes.md › Reactions long-press). Names are comma-separated with "you" last, and are also in the chip's accessible name ("😹 3: Alice, Carol, you"). Non-Owners see counts only. |
| Item ⋮ | Item card | Options per the IA role table. Mark read/unread flips state with the same motion as the dot. Archive removes the card with an exit motion and an "Undo" toast; Undo puts the card back in its old spot. Delete opens the delete dialog (FR-25); deletes have no undo. Edit opens the same Add Item modal in edit mode (title + link only, no List picker); changing the link refreshes the preview (FR-24). On failure the modal stays open with the input kept and E5 shows. |
| Add Item modal | Top bar, empty-List CTA, share route | Title "Add item". Field order **Link → (preview) → Title → List(s)** (labels "Link", "Title", "List(s)"); Link autofocused and always first. Title and List(s) are required. Entering an http/https link fetches the preview; it appears directly below Link and the Title field shows a loading indicator, then auto-fills if empty (FR-23). No title found → Title stays empty and required. **List(s)** is a MultiSelect pre-filled per FR-32 (current List → last-added accessible List → empty). No Lists → the M7 inline empty state replaces the form body; the header and close stay (FR-32). Submit is "Add item"; once confirmed, the success toast and FR-20 redirect rules apply. Where the new Item appears: Foundation › Data freshness. Full-screen on phone. Closing with unsaved input closes without a prompt. |
| Share route | Android share target | Receives the shared title, text and URL (build: build-notes.md › Share target). Opens the Add Item modal over an empty page body, filled from the share (FR-35): Link = the first http(s) URL in `url` or else in `text`; leftover text goes in Title if `title` is empty; with no URL, Link stays empty and the text goes in Title. Signed out → Sign in → back here, still filled (Signed out, State Patterns). Success: one List → that List; several → lists index (FR-20). Close/cancel → home page. |
| New list modal | Lists index | Name required; "Create" → new private List with its empty state (FR-14). |
| List settings modal | List ⋮ | Name (FR-15), Visibility as a radio group with one-line explanations (Private "Only you can see it." · Shared-limited "People you add see only their own items." · Shared-open "People you add see everything."), access list as a MultiSelect of the Owner's Friends (shown only for shared levels). An Owner with no Friends sees the access field disabled, with an inline "No friends to share with yet" and a link to Friends. Before Save, switching to Private shows an inline warning (`DESIGN.md` › Inline warning): "Heads up: saving as Private clears the access list. {names} will lose access." (FR-18). Save closes the modal and applies at once (optimistic); success toast. |
| Delete confirmation dialog | Item, List, User, Invite link, Friend removal | One dialog pattern for every delete. Names the thing, states the consequence in one or two lines (List: all Items removed for everyone; User: FR-13 consequences; Friend, FR-12: title "Remove {name} as a friend?", body "You and {name} will lose access to each other's lists. Items you've already added stay on their lists.") and "This can't be undone." Buttons: Cancel (**default focus**) and a danger button that names the action ("Delete list", "Delete user", "Remove friend"). Confirming closes the dialog and removes the thing at once (optimistic); on failure it comes back with an error toast. A List deleted from its own List page navigates to the lists index; if that fails, its row reappears there with the error toast, without navigating back. |
| Friends page | Friends | Three headed sections in this order: **Requests** (incoming; Accept / Decline), **Sent** (Cancel), **Friends** (name → Profile, ⋮). An empty section is hidden; if all three are empty, M5 shows. Each section sorts alphabetically by username. |
| Friend request controls | Profile, Friends | Profile: "Send friend request" → becomes "Cancel request" at once (optimistic; FR-8, FR-10). Friends page: Accept / Decline per incoming request (FR-11), Cancel per sent request. Accept is primary; Decline, Cancel and Cancel request are outline. Accept moves the person into Friends and clears the badge if none remain. Decline and Cancel need no confirmation. |
| Account form | Account | Fields: username, email, password, Home page. Username and password changes ask for the current password; the username field warns that the old profile URL will stop working (FR-5). Home page is a Select of "Lists index" + every accessible List; default Lists index (FR-37). Save → success toast. Each setting saves on its own. |
| Admin invites | Admin | "Create invite" with optional description → new link row with a Copy button (copied feedback). Rows show description + pending/expired; used links disappear (FR-2). |
| Admin users | Admin | A card stack (one card per User, no table) with username, email, FR-6 stats, ⋮. The Admin's own row has no "Delete user". **Reset password**: confirm → new password shown **once** with Copy and a note that it won't be shown again. **Delete user**: delete dialog with FR-13 consequences. |
| Toast | Global | Mantine Notifications: informational, never blocking; auto-close after Mantine's default delay; dismissible. Success `{components.toast-success}`, error `{components.toast-error}`. Every toast, errors included, is announced politely (Accessibility Floor; build: build-notes.md › Toasts). Archive toast carries "Undo". |

## State Patterns

| State | Surface | Treatment |
|---|---|---|
| Page loading | Every data page | Mantine animated Skeletons matching the layout (header + 4–6 cards). Static page titles ("Lists", "Friends") and static actions ("+ New list") stay real; only data parts are skeletons. No spinners for page loads. The List page and lists index show it on every visit (Foundation › Data freshness). All Items load at once in v1 (Lists are small): no pagination or lazy loading; revisit if Lists grow. |
| Page load failed | Every data page | The query fails (server error or network drop): the top bar stays; static page titles (Lists, Friends, Account, Admin) stay; on data-titled pages (List, Archived items, Profile) the header area is part of the error state. The content is replaced by the load-error state (`DESIGN.md` › Components): medium illustration, the E9 line "Something went sideways 🙀 Try again in a moment." and a "Try again" button that refetches. |
| Mutation in flight | Every mutation | **Optimistic.** The UI changes and its motion plays at once while the server works; no spinners. **Exceptions** keep a `loading` button because the next step needs the server's answer: Sign in, Sign up, Add Item submit, Edit Item save (same modal), Create list (navigates to the new List), Create invite, Reset password, username/password change. |
| Mutation error | Every mutation | Revert to the exact pre-mutation UI (instantly, no reverse motion) and show an error toast saying what failed (for example, E1 "Oops, couldn't change that. Try again?"). Form errors stay inline on the field. |
| Form validation | All forms | On blur (leaving a field) and on submit; never on every keystroke. Errors appear under their own field in `{colors.danger}`. Hints (username rules, password ≥10 chars) show before typing. Add Item with List(s) empty: "Pick at least one list." (new copy). |
| Sign-in failure | Sign in | One general error; username kept; password cleared. Rate-limited: wait message, no attempt count (FR-4). |
| Unread (Owner) | Item card | The Owner hasn't read the Item yet: `{components.card-unread}` + `{components.unread-dot}`. On the lists index the List gets a bold name and count badge. Owner only (Read privacy, Foundation). |
| Read | Item card | Plain `{components.card}`, no dot. |
| Done | Item card | Ticked off (FR-27); look per `DESIGN.md` › Done checkbox. Ticking marks Read (Interaction Primitives › Mark Read); Done is independent of Archived. |
| Archived (Owner) | List page / Archived items page | Hidden from the List; shown on Archived items with its Read/Done styling, in the Owner's sort order. Unread archived Items still count toward the badge (FR-29). **Contributors never see archived Items** anywhere; the Archived items page is Owner-only. |
| Contributor view | List page | No Read signal (Read privacy, Foundation) and no archived Items (Archived). Item cards show title/link, preview, meta, the Done checkbox, reactions, ⋮ if author. Shared-limited: only their own Items (FR-19). Shared-open: every Item, whoever added it and whatever their Friendships. |
| Sort order | List page, Archived items page | **Owner:** Unread before Read → Not-done before Done → newest to oldest. **Contributor:** Not-done before Done → newest to oldest (no Read-based ordering). The server sorts (Foundation). |
| Lists index order | Lists index | Each List is ordered by the creation time of the newest Item the viewer can see **now**, newest first. **Owner:** the newest Item on the List. **Shared-open Contributor:** the newest unarchived Item. **Shared-limited Contributor:** the newest of their own Items. A List with no visible Items uses its own creation time (build: build-notes.md › Ordering queries). No ordering depends on Read (Read privacy, Foundation), and on Shared-limited only the viewer's own Items count, so nothing about other Users' activity leaks. Accepted side effect: on a Shared-open List, archiving or deleting the newest Item can drop the List for Contributors, matching what they see on the List page. |
| Deferred re-sort | List page | Foundation › Data freshness. |
| Empty | Lists index, List, Archived items, Friends, Profile; inline: Admin › Invite links, Add Item modal | Voice and Tone › Empty states. M1 keeps the page header and "+ New list" above it. |
| Not found / not allowed | Any | Shared 404 (Information Architecture lists every case). |
| Home-page fallback | Sign in / PWA launch | Chosen List gone or inaccessible → lists index, silently (FR-38). |
| Signed out | Any | Redirect to Sign in, then return to the original destination (all routes, not only the share route). The return destination is always a page within SociaList (build: build-notes.md › Share target). |
| Offline | Any | Out of scope (FR-36). Mutations that fail offline use the normal error toast. |

## Interaction Primitives

- **Tap/click to act**; each control is its own target. No swipe gestures, no drag in v1.
- **Mark Read** (Owner only; this is the full list of triggers): tap the dot (link Items); tap the dot + title line (text-only Items); follow the link from the title, URL line or preview (FR-26); Item ⋮ → Mark read; or tick Done. Unticking Done leaves Read as it is.
- **Links open in a new tab.** Following a link (click or middle-click) marks it Read at once in the background, but **the mark-Read motion waits** until the SociaList tab is visible again. If the tab is still visible about 300ms after the click (Ctrl/Cmd-click, middle-click, or a background-tab open), the motion plays at once instead. If the server later fails, the card reverts and an error toast appears. "Open in new tab" from the context menu doesn't mark Read (accepted). (build: build-notes.md › Link opening & mark-Read events)
- **Keyboard:** Mantine defaults: Tab order follows reading order, Escape closes the topmost modal/menu/popover and returns focus to its trigger, Enter submits forms. No custom shortcuts in v1.

## Motion

All motion is small, quick and playful; it never blocks the next action and never covers the screen. No full-screen or large animations, no literal unwrapping. Decorative moments stay short (up to about 0.5–1s). Anything that moves the layout stays near 300ms so the List never feels sluggish. Input is never locked while motion plays. Easing: ease-out on enter, ease-in on exit, a slight overshoot on pops. Shadows and the Done burst are never clipped at rest (build: build-notes.md › Motion implementation).

| Moment | Motion | Duration |
|---|---|---|
| Mark Read | The dot **pops**, the wash and stripe **fade** out, the title **slides left** into the dot's space. | ~400ms |
| Mark unread | The reverse of Mark Read: the dot pops in, the wash and stripe fade in. | ~400ms |
| Done | A small burst of **particles sparkles out of the checkbox** (gold, orange, cherry), then settles to the mauve tick. If the Item was Unread, mark-Read plays alongside. | 600–800ms |
| Un-Done | Instant: the tick clears, the title returns to normal. | 0 |
| Archive | The card exits: its height and the gap below it collapse, so the stack closes up smoothly and never jumps. | ~300ms |
| Unarchive / Undo | The card **slides down into its old spot while fading in**, its height (and the gap below it) expanding to push the cards below down at the same time. | ~400ms |
| Unarchive (Archived items page) | Same as the Archive exit: the card leaves the Archived items page and the stack closes up. | ~300ms |
| Toast | Mantine Notifications default enter/exit. | Mantine default |
| Reduced motion | Under `prefers-reduced-motion: reduce`, **all motion is removed**, fades included: every change is instant, no particles, skeleton shimmer off, toasts appear and disappear without transitions. Entering cards appear; an archived card disappears at once; nothing is left half-shown. Accepted side effect: the toast progress bar doesn't show under reduced motion (build: build-notes.md › Reduced motion). | 0 |

## Accessibility Floor

Behavioural. Visual contrast lives in `DESIGN.md` › Colors. Target: **WCAG 2.2 AA where feasible** without excessive overhead.

- **No nested interactive elements.** No whole-card links or buttons that contain other controls; the List name, Item title, dot, checkbox, chips and ⋮ are siblings.
- **Targets** meet WCAG 2.5.8 (≥24px) everywhere; sizes in `DESIGN.md` › Layout & Spacing.
- **Icon-only controls keep accessible names**: nav ("Lists", "Friends", "Admin"), "Add item", "{name}, account menu", "List menu", "Item menu", "Mark read", "Add reaction", Visibility ("Private" / "Shared: friends see only their own items" / "Shared: friends see all items", also the tooltips), badge ("2 unread"), Friends with requests ("Friends, N friend request(s)"). Icon-only nav items also get a Tooltip.
- **Done checkbox** is labelled with the Item title ("Done: {title}") and exposes checked state. For Contributors it is not focusable and not a control: the box and tick are hidden from screen readers, and visually hidden "Done" / "Not done" text in the card still announces the state (build: build-notes.md › Forms & inputs).
- **Unread state** (Owner) is announced, not only shown: the "Mark read" button exists only on Unread Items, and the card exposes "Unread" in its accessible text (a visually hidden "Unread" label).
- **Reaction chips** expose emoji, count, whether you reacted, and (Owner) who reacted. Who-reacted is never hover-only.
- **Focus:** visible `{components.focus-ring}` on everything; dialogs trap focus; destructive dialogs focus Cancel first; focus returns to the trigger on close.
- **Toasts** use a polite status live region (not an alert), error toasts included.
- **Reduced motion** honoured: all motion removed (Motion).
- **Links opening a new tab** carry a visually hidden "(opens in new tab)".
- **Zoom/reflow:** usable at 320px width and 200% zoom without sideways scrolling (FR-31 one-handed form).

## Responsive & Platform

Mantine default breakpoints.

| Breakpoint | Behaviour |
|---|---|
| `< xs` (extra-small) | "Add item" becomes icon-only (accessible name kept). |
| `< sm` (phone; "mobile" = below sm) | Nav links icon-only (Lists, Friends, Admin). Modals (Add Item, List settings, New list, confirmation dialogs) are **full-screen** (Save placement: `DESIGN.md` › Modal). Toasts use the phone container (`DESIGN.md` › Toast). Gutter, card gaps and touch targets per `DESIGN.md` › Layout & Spacing. |
| `≥ sm` | Nav icon + label. Modals centered. Content column centered, max `{spacing.content-max-width}`. `{spacing.target-desktop}` targets on pointer devices (switching on pointer type, not width alone). |

**PWA.** Installable (FR-34); **no in-app install prompt** in v1; Users install from the browser menu. **Share target is Android (Chrome) only** (FR-35); iOS Users copy/paste via Add Item (UJ-2). Supported browsers per FR-36. App icon per `DESIGN.md` › Brand & Style.

## Inspiration & Anti-patterns

- **Lifted from Bump (bumpmaps.com):** generous small animation and playfulness in everyday moments. Its "conversation as canvas" idea was noted but not adopted; SociaList stays a list.
- **Lifted from gift-giving (mood only):** colour and small action moments; never a literal unwrap that delays the user.
- **Rejected:** louder colour directions (Confetti Drawer, Parade Float); scoreboard mechanics (SM-C1, see Voice and Tone); flat-list depth; whole-row tap targets; in-app theme toggle; in-app PWA install prompt; big or full-screen animations.

## Key Flows

Cast: **Alice** (sender, Android and iPhone), **Bob** (List Owner), **Carol** (Bob's Friend), **Dana** (newly invited), **Sam** (the Admin), **Erin** (Sam's climbing friend, invited in UJ-7). UJ-1 and UJ-2 are the PRD journeys (PRD §2.3) with UX beats layered on; ★ marks the climax. UJ-3 onward are UX-owned IDs, not in the PRD; back-port them under these numbers if the PRD adds journeys.

### UJ-1. Alice sends Bob a funny post from her Android phone (PRD)

1. In Bluesky, Alice taps Share and picks SociaList.
2. The share route opens the Add Item modal: Link filled, Bob's List pre-selected in List(s) (FR-32).
3. The preview appears under Link; the Title loads, then fills itself.
4. She taps "Add item"; the button shows loading until the save is confirmed.
5. ★ Toast "Sent to Bob 🎁"; she lands on Bob's List.
6. Later Bob opens his lists index: Bob's List is bold with a gold count badge. He opens it; Alice's Item is at the top as an unread card with the preview image.
7. He taps the gold dot ("Mark read") without following the link; the mark-Read motion plays. He adds a 😹 reaction from the picker.

Failure: no title found → Title stays empty and required; Alice types one. Signed out → Sign in, then back to the filled form.

### UJ-2. Alice sends Bob a funny post from her iPhone (PRD)

Unlike UJ-1, iOS has no share menu.

1. Alice copies the post's link in Bluesky, opens the SociaList PWA and taps the icon-only "Add item" in the top bar.
2. She pastes into the autofocused Link field; Bob's List is pre-selected.
3. ★ Then as UJ-1 steps 3–5: preview, Title, "Sent to Bob 🎁", Bob's List.

Edge: she picks two Lists in List(s); the toast says "Sent to 2 lists 🎁" (S3) and she stays on the page she was on (FR-20).

Failure: a disallowed scheme (FR-21) → inline error on Link (Form validation).

### UJ-3. Bob catches up on his lists

1. Bob opens SociaList on his home page, the lists index.
2. Two Lists are bold with gold unread count badges.
3. He opens "List A". Unread Items sit at the top (Sort order).
4. He taps the first Item's title (a link). It opens in a new tab; mark-Read fires in the background.
5. ★ He comes back to SociaList. Only now does the mark-Read motion play (Interaction Primitives).
6. He ticks the checkbox; the sparkle flourish plays at once.
7. The next unread Item is Carol's text-only "Bring gift for Alice to party". He taps its dot + title line; the same motion plays. He leaves it not Done.
8. The cards stay put until his next load (Foundation › Data freshness).

Failure: a mark-Read fails → reverts, E1.

### UJ-4. Dana joins from an Invite link

1. Sam texts Dana an Invite link (UJ-7).
2. The sign-up page says "You're invited to SociaList! 🎉".
3. She fills username, email and password; errors appear under their fields on blur (Form validation).
4. She taps "Create account"; it loads.
5. ★ She lands on her new private List and its M2 empty state.
6. Sam is already in her Friends. No in-app install prompt (PWA).

Failure: an expired, used or wrong link → the shared 404. A taken username (ignoring case, FR-3) → inline error under Username; the rest of the form is kept.

### UJ-5. Bob makes a party-planning List and shares it

1. On the lists index Bob taps "+ New list".
2. He names it "Alice's party" → "Create".
3. He lands on the empty, private List (M2).
4. ⋮ → "List settings".
5. He picks Shared-open, adds Carol and Dana from his Friends (Bob and Dana are already Friends), and saves.
6. The List header shows it's shared (not with whom); the lists-index row's Visibility icon changes from Private to Shared-open.
7. ★ Carol opens Add Item and "Alice's party" is in her List picker.

Edge: switching back to Private warns that the access list will be cleared (List settings modal).

Failure: the save fails → reverts, E6.

### UJ-6. Carol and Dana become Friends

1. "Alice's party" is Shared-open (UJ-5), so Carol sees every Item on it, Dana's included, even though she and Dana aren't Friends yet. She taps Dana's name on one of them.
2. Dana's Profile shows the non-Friend view with "Send friend request".
3. Carol taps it; it becomes "Cancel request".
4. Dana sees a badge on Friends in her top bar.
5. On Friends, Carol's request is under Requests with Accept and Decline.
6. ★ Dana taps Accept: Carol moves into Friends and the badge clears.
7. Carol reopens Dana's Profile: the header ⋮ now has "Remove friend", and M6 shows, since she can't access any of Dana's Lists yet.

Edge: Dana opens ⋮ → Remove friend on Carol; the delete dialog explains the consequences (FR-12).

Failure: sending or accepting fails → reverts, E7.

### UJ-7. Sam the Admin invites a friend and resets a password

1. Sam opens Admin → Invite links.
2. "Create invite", description "Erin from climbing", create.
3. The new link appears with Copy; he taps it, sees the copied toast (S19), then texts it to Erin.
4. A week later Erin forgets her password. Sam opens Admin → Users → Erin's ⋮ → "Reset password" and confirms.
5. ★ The new password appears once (Admin users). He copies it and texts Erin.

Edge: ⋮ → "Delete user" → the delete dialog. Sam's own row has no "Delete user".

Failure: Create invite or Reset password fails → the button stops loading, E9; nothing is created.

### UJ-8. Bob sets List A as his home page

1. Avatar → "Account".
2. He changes Home page from "Lists index" to "List A" and saves; the S17 toast appears.
3. ★ Next time he opens the PWA, he lands straight on List A.

Edge: if List A is deleted or he loses access → Home-page fallback (State Patterns).

Failure: the save fails → reverts, E6.

### UJ-9. Bob archives an Item and finds it again

1. On List A, "Concert tickets" is Read and Done.
2. Item ⋮ → "Archive".
3. The card exits; the S5 toast offers "Undo".
4. Weeks later: List ⋮ → "Archived items".
5. The Archived items page shows "← List A" above the title and the archived Items.
6. ★ He opens the ticket link, then ⋮ → "Unarchive"; the Item returns to List A.

Edges: an Unread archived Item keeps unread styling here and counts toward the badge (Archived). Nothing archived → M4.

Failure: Archive or Undo fails → reverts, E4.

### UJ-10. Bob deletes an old List

1. The party is over.
2. From the lists-index row ⋮ or the List header ⋮, Bob picks "Delete" [FR-16].
3. The delete dialog names the List and its consequence; Cancel has focus.
4. ★ He confirms. From the List page he lands on the lists index; a toast confirms and the row is gone.

Edges: if it was his home page → Home-page fallback. Carol, with it open, gets the shared 404 on next load.

Failure: the delete fails → the row reappears on the lists index, E8 (Delete confirmation dialog).

### UJ-11. Alice signs back in

1. Alice's session expired after 30 days of inactivity (NFR-9).
2. She taps the PWA icon and gets the Sign in page.
3. She mistypes; "Hmm, that username and password don't match. Try again?" appears; her username stays.
4. ★ She signs in and lands on her home page.

Edges: arriving from the Android share menu → after sign-in she lands on the filled Add Item modal (FR-35). Rate limit and the forgotten-password line: Sign-in failure and Sign in form.

### UJ-12. Carol looks at Bob's Lists as a Contributor

1. Carol opens her lists index. "Alice's party" shows its name in regular weight and "By Bob", with no badge, Visibility icon or ⋮; its place in the order comes from the newest Item she can see.
2. She opens it. The cards have no dot, wash or stripe; Not-done Items come first, then newest.
3. Dana's "Balloons" Item shows a mauve ticked checkbox and a struck title: Bob marked it Done. Carol can't change it, and the box has no hover.
4. Bob archived an old Item yesterday; for Carol it isn't there, and with no List ⋮ she has no way to the Archived items page.
5. ★ She adds 😻 to Dana's Item; her chip shows as selected with the count (no names: who-reacted is Owner only).

Edge: on Bob's Shared-limited "Gift ideas" she sees only her own Items, and that List's lists-index place follows her newest Item there. None yet → M3.

Failure: the reaction fails → reverts, E3.

## Open Questions

None.
