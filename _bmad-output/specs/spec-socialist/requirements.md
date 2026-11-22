# Requirements — SociaList v1

These are the testable consequences behind each capability. FR and NFR IDs are stable and shared with `ARCHITECTURE-SPINE.md` (`binds:`) and `EXPERIENCE.md`. When an AD rule is cited, it says how the requirement is built.

## CAP-1 Admin bootstrap and Invite links

- **FR-39** The first Admin is created by a one-time server command that is separate from the web app code. No page or request can create or promote an Admin, not even an Admin's. Sign-up is impossible until the command has run (AD-12).
- **FR-1** The Admin creates an Invite link with an optional short description. It allows one sign-up and expires 7 days after creation. Only the Admin can create, view or delete Invites.
- **FR-2** The Admin sees all Invites, with description and status, and can delete any of them. A used Invite is deleted automatically. A deleted Invite behaves exactly like one that never existed.

## CAP-2 Invite sign-up

- **FR-3** A valid Invite lets a person choose a username, an email and a password.
  - Success creates the User and a private List (an ordinary List), makes the User Friends with the Admin who created the Invite, consumes the Invite, and redirects to that List.
  - Expired, used, deleted and unknown Invites return the same 404. The sign-up page shows no inviter data.
  - Usernames are 1 to 32 characters from `[A-Za-z0-9_-]` and unique ignoring case. Email is required.
  - Passwords have a minimum of 10 characters and no other rules.
  - A failed sign-up does not consume the Invite. When two people use one Invite at once, exactly one sign-up succeeds (AD-13).

## CAP-3 Sign-in and sessions

- **FR-4** Sign in with username and password, and sign out. Every page and action except sign-in and sign-up requires a session.
- **NFR-3** Repeated failed sign-ins are slowed or blocked by the app, not by the reverse proxy. The deployer configures the trusted proxies so that limits apply to the real client address (AD-11).
- **NFR-9** A session expires after 30 days of inactivity, and any request extends it. A regular User is never asked for a password just to add an Item.
- **NFR-4** Passwords are stored only as salted hashes from a slow algorithm, and never logged. The only plaintext exception is an Admin-reset password, shown once.

## CAP-4 Account self-management

- **FR-5** A User can change their username, password and email at any time. Username and password changes require the current password, and an email change does not.
  - Email is visible only to the User and the Admin. The app sends no email.
  - After a username change, the old profile URL returns 404 (accepted).

## CAP-5 Admin user oversight

- **FR-6** The Admin sees every User with: total Items created, Items created in the last 30 days, and Lists owned. These are counted live, so deleted rows don't count. The Admin can reset any User's password to a random value, shown once (that User's sessions are revoked, per AD-12). Self-service and email-based resets are out of scope.
- **FR-13** The Admin can delete a User, and Users cannot delete themselves.
  - The deleted User's Friendships and Friend requests are removed.
  - Their Items on other Users' Lists stay, with the author shown as "deleted user".
  - Lists they owned are deleted with their Items.
  - An Admin account can't be deleted through the app (AD-7).

## CAP-6 Profiles and Friends

- **FR-7** Any signed-in User can open a profile at a URL keyed by username.
  - A non-Friend sees the username and a send-request button.
  - A Friend sees the username, a remove-Friend button, and a table of that User's Lists the viewer can access.
- **FR-8** A User sends a request from a non-Friend's profile. A second request is blocked while one is pending. While a request is pending, the button becomes Cancel. Sending to someone who has already sent you a request accepts theirs (AD-6).
- **FR-9** The Friends page lists incoming requests first, then sent requests, then Friends. The Friends nav link shows a badge while there are incoming requests.
- **FR-10** The sender can cancel a pending request from the recipient's profile or from the sent list. The request then disappears for the recipient.
- **FR-11** The recipient accepts or declines each incoming request. Accepting makes the two Users Friends. A decline sends no notice.
- **FR-12** Either Friend can remove the other from the other's profile.
  - Each immediately loses access to the other's Lists, and those Lists leave their lists index.
  - Each is removed from every access list the other owns.
  - Items already added stay on their Lists.
  - Backstop: a List is never shown to a User who is not its Owner or a Friend of its Owner, even if a stale access entry exists.

## CAP-7 Lists lifecycle and lists index

- **FR-14** A User creates a List by giving it a name. New Lists are private. A User may have zero Lists.
- **FR-15** The Owner can rename a List.
- **FR-16** The Owner can delete a List after confirming. This removes every Item, whatever its state, for everyone.
- **FR-17** The lists index shows every List the User owns or can access, and the List name opens it.
  - Every row shows the name and the Owner.
  - Owned rows also show Visibility and unread count.
  - Rows are ordered by the newest Item the viewer can see, then by List creation (AD-5).

## CAP-8 Visibility and access list

- **FR-18** The Owner picks private, shared-limited or shared-open, and adds or removes Friends on the access list.
  - Only the Owner's Friends can be added.
  - Switching to private clears the access list, and a later switch back to a shared level starts with it empty.
  - Switching between the two shared levels keeps the access list.
  - A save applies to everyone at once.
  - A private List can never have access entries, even under concurrent writes (AD-6).
- **FR-19** A User opens a List they own or can access.
  - The Owner sees all unarchived Items.
  - Shared-limited viewers see only the Items they added.
  - Shared-open viewers see all unarchived Items.
  - A List without access gets the same response as a List that doesn't exist.

## CAP-9 Add Item

- **FR-20** The Add Item form is available throughout the app. It has a List choice, a required title and an optional link.
  - The List choice offers every List the User owns or is on the access list of.
  - Choosing several Lists creates an independent copy in each. Editing or deleting one copy leaves the others alone.
  - Every Item records its author and when it was added, and anyone who can see the Item sees both.
  - An Item without a link is text-only. There is no description field.
  - Saving shows a loading state, then a success message. Afterwards:
    - one List chosen: go to that List;
    - several Lists chosen from an app page: stay on the page;
    - several Lists chosen from the share route: go to the lists index.
- **FR-21** The allowed link schemes are `http:`, `https:`, `mailto:` and `tel:`. Any other scheme (including `javascript:`, `data:` and `vbscript:`) is rejected with a clear message. The allowlist is short and can be extended later. Links render as followable links.
- **FR-31** A visible Add Item control on every signed-in screen opens the form in one tap. On a phone the form has no sideways scrolling and can be used with one thumb.
- **FR-32** The form pre-selects:
  - the List being viewed, if the User can add to it;
  - otherwise the last List the User added to that they still have access to (after a multi-List add, the first one selected);
  - otherwise nothing.

  The User can change the selection, including choosing several Lists. With no Lists available, the form shows "no lists available".
- **FR-33** After a successful save, every view on screen that should show the new Item updates without a reload. Changes from other Users appear on the next load (NFR-11).

## CAP-10 Link previews and title autofill

- **FR-22** For `http(s)` links only, the server fetches the page's title and image and shows them with the Item.
  - If the fetch fails or the page has no metadata, the Item shows as a plain link with its title, and no error is shown.
  - Each preview is fetched once and stored, image included, and served from the app's own storage. The browser never contacts the linked site, and previews are not re-fetched when a List is viewed.
- **NFR-7** Fetches cannot reach the server or private networks by address (`localhost`, private ranges, cloud metadata, IPv6-mapped) or by a domain name that resolves or rebinds to one, including through redirects. Fetches are limited in time and size (AD-14).
- **FR-23** When a User enters an `http(s)` link with an empty title, the title fills in from the page, and the User can change it before saving. The field shows a loading indicator during the lookup. If no title is found, the field stays empty and the User must type one.

## CAP-11 Edit and delete Items

- **FR-24** Only the author can edit an Item's title and link, and never while the Item is archived, even when the author is the Owner. Nobody else can edit, the Owner included. Changing the link refreshes the preview.
- **FR-25** The author or the List's Owner can delete an Item. While it is archived, only the Owner can.

## CAP-12 Owner Item states

- **FR-26** The Owner sees an Unread indicator on Unread Items.
  - Contributor-added Items start Unread, and Owner-added Items start Read.
  - The Owner marks an Item Read by:
    - selecting the indicator;
    - following the link;
    - marking it Done;
    - using the Item menu.

    A text-only Item can't be marked Read by following a link, since it has none.
  - Contributors never see Read or the indicator. The server returns Read as null to non-Owners, so order, names, counts and rows can't reveal it.
  - Editing never changes Read, Done or Archived.
- **FR-27** The Owner toggles Done with a check control. Marking an Unread Item Done also marks it Read, and un-marking Done leaves Read as it is. Contributors see the control in its current state but can't change it, and the server rejects their changes.
- **FR-28** The Owner's Item menu offers Mark read (if Unread), Mark unread (if Read), Archive (if not archived) and Unarchive (if archived).
- **FR-29** The Owner's default view hides Archived Items, and an archived-items link opens all Archived Items on the List.
  - Archiving changes neither Read nor Done.
  - Unread Archived Items still count toward the index's unread count (accepted).
  - Only the Owner sees Archived Items or opens the archive view, and anyone else gets not-found.
  - While an Item is archived only the Owner can act on it, nobody can edit it, and a non-Owner author can neither see nor delete it.

## CAP-13 Reactions

- **FR-30** Anyone who can see an Item can add reactions from a fixed emoji set defined in the app (changeable in a later release) and remove their own.
  - Each User can use each emoji once per Item and can use several different emojis.
  - Every viewer sees per-emoji counts, and only the Owner sees who reacted.

## CAP-14 PWA, share target, browsers

- **FR-34** The app is an installable PWA. There is no in-app install prompt.
- **FR-35** On platforms that support it (currently Chrome on Android), the PWA is a share target accepting `title`, `text` and `url`.
  - A share opens the Add Item form with the title and link filled in and the List pre-selected per FR-32. A signed-out User signs in first and then lands on the filled-in form.
  - The link is the first `http(s)` URL in `url`, or else in `text`. Leftover text becomes the Title when the shared title is empty. With no URL anywhere, the link stays empty and the text becomes the Title.
  - Platforms without share-target support work as usual.
- **FR-36** Every feature works on the current and previous major versions of Safari (iOS, macOS), Chrome (Android, desktop) and Firefox (Android, desktop), except share-target submission. There is no offline use beyond installing.

## CAP-15 Home page

- **FR-37** On their account page, a User chooses as home page either the lists index (the default) or one List they can access. Sign-in lands on the home page, and sign-up still lands on the first List.
- **FR-38** If the chosen List is deleted or the User loses access to it, the home page becomes the lists index.

## Cross-cutting

- **NFR-1** Every read and write of a List, Item, reaction or profile is checked on the server, never only hidden in the UI.
- **NFR-2** Unknown and inaccessible Lists, Items, reactions, Friend requests and Invites give the same response. The accepted exceptions:
  - a signed-in User can tell whether a username exists (FR-7);
  - holders of a valid Invite can tell that a username or email is taken at sign-up (FR-3);
  - an email change can reveal that the email is in use (FR-5).
- **NFR-5** The app is served over HTTPS only, with standard security headers (strict CSP per AD-15).
- **NFR-6** Titles, usernames, List names and preview data are untrusted text and never execute in a browser.
- **NFR-8** Private by default:
  - New Lists are private.
  - Email is visible only to the User and the Admin.
  - Read and Archived are visible only to the Owner. Done is visible to anyone who can see the Item, and only the Owner can change it.
  - There are no third-party analytics or trackers.
- **NFR-10** One container on 1 vCPU and 1.5 GB of memory, for 10 to 20 Users and comfortable up to about 50.
- **NFR-11** Other Users' changes appear on page load. There is no live push.
- **Not required:** backup and restore, which belong to whoever runs the database and the media volume.
