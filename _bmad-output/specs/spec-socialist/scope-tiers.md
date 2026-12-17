# Scope tiers — SociaList v1

Everything in SPEC.md is in v1. If time runs short, cut from the bottom of this list first.

| Tier | Cut order | Capabilities / FRs |
|---|---|---|
| Core, do not cut | never | CAP-1 to CAP-5 (§Accounts: FR-1 to FR-6, FR-13, FR-39); CAP-6 profiles and Friend add/remove (FR-7 to FR-12); CAP-7, CAP-8 with private and shared-open (FR-14 to FR-19); CAP-9, CAP-11 (FR-20, FR-21, FR-24, FR-25, FR-31 to FR-33); CAP-14 install + browsers (FR-34, FR-36) |
| Cut in the worst case | 3rd | CAP-12 Read/Done/Archived (FR-26 to FR-29) |
| Cut later | 2nd | shared-limited Visibility (part of FR-18, FR-19); CAP-10 previews and autofill (FR-22, FR-23); share target (FR-35) |
| Cut first | 1st | CAP-13 reactions (FR-30); CAP-15 home page (FR-37, FR-38) |

## Parked for after v1

These are not built. They are listed so that v1 doesn't rule them out.

- **Telegram bot.** This is the likeliest first addition, because it covers iPhones, which have no share target, and most friends already use Telegram. The idea is that a friend shares to the bot, which asks "which friend?" and then "which list?" with buttons. Still open: how a Telegram account links to a SociaList account (perhaps through the invite flow), and whether the bot is the main way to add or a supplement to the web form. Other fallbacks are an iOS Shortcut and a bookmarklet. Architecturally it would be a new client of the same services.
- **Make-or-break trigger.** If friends keep texting links instead of using SociaList, fixing submission comes before anything else.
- **Fun layer.** Animated sticker surprises when opening a List a friend added to, sound or video shares, and comments. Media would reuse `media/` and the AD-14 serving rules.
- Anonymous submissions, perhaps through a per-List submit link.
- Save/bookmark. Still to decide: what "saved" adds beyond Read, Done and Archived, and whether it means a Saved view across Lists.
- Sharing Read status with Contributors. This would need per-user Read state.
- Loosening permissions, for example letting Contributors edit or archive.
- Passkeys, which would be added as a Better-Auth plugin on the AD-11 allowlist.
- Live updates and subscriptions.
