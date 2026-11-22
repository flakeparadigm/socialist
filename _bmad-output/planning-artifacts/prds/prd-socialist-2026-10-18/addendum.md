# Addendum: Socialist PRD

Detail that does not belong in the PRD body: decisions already made, notes for architecture, and ideas parked for later.

## Decided at finalize

- **First Admin (FR-39).** Created by a one-time command outside the app code, so that no vulnerability in the web app can create an Admin.
- **Rate limiting (FR-4).** The builder expects the auth library (Better-Auth) to provide rate limiting and related protections. The deployer only needs to configure trusted proxies. The reverse proxy is not relied on for security.
- **Item states.** The brief described one state per Item. The PRD uses three flags (Read, Done, Archived), independent except that marking an Item Done also marks it Read (FR-27), by decision.

## For architecture

- **FR-7, profile URLs.** Keyed by username. A username change breaks old URLs by design.
- **FR-12, unfriending.** Unfriending must remove access immediately, and Lists must never be shown to non-Friends. Do both: (a) delete the access-list entries when the friendship ends; (b) check friendship at read time on every List query, as the backstop. Decide the data model in architecture.
- **FR-22, preview safety.** Fetching user-supplied URLs on the server risks reaching:
  - localhost and private IP ranges
  - cloud metadata addresses
  - domain names that resolve to those addresses, or are re-pointed later (DNS rebinding)
  - redirects to private addresses

  Also set response size and time limits. The builder wants this investigated before building, including whether an existing library or service already solves it.
- **FR-22, preview cache.** Previews are cached by the server, images included. Decide disk limits, image resizing, whether and when to refresh a preview, and what happens to cached data when an Item is deleted. Size it for 10 to 20 Users on a small server.
- **FR-33, live update.** The builder expects the client state store (Relay) to update directly when the create mutation succeeds, instead of refetching.
- **FR-35, share target.** Android Chrome often delivers the shared URL in the `text` parameter, not `url`; handle both as the PRD describes. iOS Safari has no share target support.
- **Item model.** Items are a title with an optional link in v1, but media may come later. Do not hard-wire Items to "link or text only". Uploads would bring storage and preview questions.

## Parked for later

- **Telegram bot (likely the first addition).** Most friends already use Telegram, and it covers iPhones, where share target is unavailable. Flow idea: a friend shares a link or text to the bot, and it asks "which friend?" then "which list?" with buttons. Open: how a Telegram account links to a Socialist account (maybe through the invite flow), and whether the bot is the main way to add or a supplement to the web form. Other fallbacks: iOS Shortcuts, a bookmarklet.
- **Make-or-break risk.** If friends keep texting links instead of using Socialist, fixing submission comes first (see §7.2 and SM-3).
- **Fun layer, after the basics.** Animated sticker surprises when opening a List a friend added to; sound or video shares; comments.
- **Anonymous submissions.** Possibly through a per-List submit link.
- **Save/bookmark for later.** Dropped from v1 as more complicated than expected. Needs a decision on what "saved" adds beyond Read, Done and Archived, and whether it implies a cross-List Saved view.
- **Sharing Read status** with Contributors or other Users.
- **Passkeys.** Deferred from v1. The tech-stack brainstorm had planned passkeys with a password fallback.
- **Loosening permissions,** such as Contributors editing or archiving.
