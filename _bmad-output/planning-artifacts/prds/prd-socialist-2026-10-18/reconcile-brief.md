# Input reconciliation: product brief (brief.md + addendum.md) vs PRD (prd.md + addendum.md)

Excluded as deliberate: share-menu submission in v1 (Chrome Android), save/bookmark parked, default list removed, reaction user identities visible only to Owner.

## Gaps (silently dropped or contradicted)

1. **Item model extensibility constraint dropped (brief addendum, "fun" layer).** The brief says the item model should not be hard-wired to "URL or text only", because media brings upload/storage and preview questions. The PRD fixes Item as "required Title + optional Link", states "there is no description field", and lists no extensibility note for architecture. Suggest a line in the PRD addendum "For architecture" so the data model stays open to other item types.

2. **Item states reframed (brief Solution).** The brief describes one state per item: unread, read, done, or archived. The PRD makes Read, Done and Archived independent flags that can combine (§4.5). This is likely an intentional refinement, but it isn't flagged as a change. The Archived-and-Unread counting quirk in FR-29 comes from it.

3. **Brief's central risk and fallback trigger only partly carried over (brief Risks).** The brief names "friends keep texting me instead of opening the app" as the make-or-break risk, with "if friends don't bother, fix submission first". The PRD keeps only the iOS/Telegram angle (§7.2, §9 Q4). iOS is a core v1 platform (UJ-2) but needs copy, open the app, and paste. SM-3 has no stated response if it fails for everyone, not just on iOS.

4. **Vision tone and future direction thinned (brief Vision).** The brief's vision of "a shared place for 'look at this'... with a bit of personality" and the post-basics order (Telegram bot, comments, sticker surprises, sound/video, anonymous) is not in the PRD. The PRD Vision drops the personality framing, and §6 lists the later ideas only as non-goals. The parked Telegram open questions are also gone: how a Telegram account links to a Socialist account (maybe via invite), and whether the bot is the main path or a supplement.

5. **Smaller items.**
   - Brief says Admin sees "share counts"; PRD FR-6 gives Items created (total and 30 days) and Lists owned, which is close but not the same.
   - Brief says "one or more lists per user"; PRD allows zero. This follows from the removed default list, so it's fine.
   - The brief's per-list anonymous submit link idea is not carried into the PRD parked list. It is only a general "no anonymous submissions" non-goal.
   - Brief tech context says client-side SPA and a single Docker image. The PRD says single container (NFR-10) but not SPA. The addendum mentions Relay, so this is covered enough.

## Aligned (no action)
Permissions table, three visibility levels, invite-only accounts, friends, PWA, refresh-on-load, security priority, hobby/no-scale tone, Telegram parked, server specs.
