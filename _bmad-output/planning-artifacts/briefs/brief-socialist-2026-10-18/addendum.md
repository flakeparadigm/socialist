# Addendum: Socialist

Parked ideas and detail that do not belong in the brief body.

## Permissions model (v1, opinionated, loosen later)

| Action | Who |
|---|---|
| Edit an item | Item's creator only |
| Delete an item | Item's creator or the list's owner |
| Mark read / done / archive | List owner only |
| Distribute invite links, view all users | Admin |

Sharing levels per list: **private**, **shared-limited** (member sees their own submissions and the reactions/comments on them), **shared-open** (member sees all items and reactions/comments).

## Parked: Telegram bot submission (future version, not v1)

- Why: the PWA Web Share Target API is in v1 but only works on Chrome for Android, so the bot would cover other platforms such as iPhones. Most of the friend group already uses Telegram. Chosen as a good-coverage starting point, not a hard requirement.
- Flow idea: friend shares a link/text to the bot, bot asks "which friend?" then "which list?" with option buttons.
- Open: how a Telegram account links to a Socialist account (maybe via the invite flow); whether the bot is the main path or a supplement to the web form.
- Other fallbacks if Telegram falls short: iOS Shortcuts, a bookmarklet.

## Parked: "fun" layer (post-basics)

- Animated sticker surprises: when a list owner opens a list a friend has added to, stickers the friend shared pop up / animate.
- Richer item types: friends sharing sound files or video (user unsure; explore once basics work).
- Implication to keep in mind, not decide now: the item model should not be hard-wired to "URL or text only", and media would bring upload/storage and link-preview questions (already flagged as deferred in the tech-stack brainstorm).

## Parked: future ideas

- Anonymous submissions (no account), possibly via a per-list submit link.
- Loosening permissions (e.g. members editing/archiving) if friends ask for it.

## Technical context (from tech-stack brainstorm, 2026-10-17)

Stack decisions live in `_bmad-output/brainstorming/brainstorm-fullstack-tech-stack-2026-10-17/brainstorm-intent.md`. Product-relevant constraints: self-hosted single Docker image on a 1 vCPU / 1.5GB server; client-side SPA; refresh-on-load for updates (no realtime at first); friends' data security is the top priority; invite-only vs open sign-up was deliberately left as a product decision.
