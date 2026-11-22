# Validation Report — SociaList (Round 2)

- **DESIGN.md:** `_bmad-output/planning-artifacts/ux-designs/ux-socialist-2026-11-21/DESIGN.md`
- **EXPERIENCE.md:** `_bmad-output/planning-artifacts/ux-designs/ux-socialist-2026-11-21/EXPERIENCE.md`
- **Run at:** 2026-11-21T13:55:43Z

## Overall verdict

Round 2. The round-1 edit landed well and the pair is now a strong contract. All 279 token references in both files resolve, every light colour role has a -dark twin except the intentional unread-badge-ring, every round-1 Components gap has a row, and the new UJ-12 covers the Contributor view. Of the 48 round-1 items, 41 are fully resolved. One fix regressed: the new Mantine mapping themes MultiSelect pills as orange-1 with text ink, and in dark mode the ink turns cream while the fill doesn't, giving 1.05:1. Fix that and four medium gaps (the Friends badge ring contradicting its token, nav-link hover at 4.23:1, the focus ring inside filled toasts at 1.70–2.54:1, and the Contributor lists-index order) before story-dev. The edit also added repetition and backend detail; it isn't harmful, but it will drift.

The two extra lenses agree that nothing is structurally broken. Consistency finds every round-1 decision in both spines; what's left is mostly in the PRD, where FR-19 and the addendum still describe the old model, and in the lists-index rule, which asks for "the newest Item they can see" but prescribes one List-level timestamp that can't produce it. All three reviewers flagged that rule, and it is the one product call left. Buildability rates the spec buildable after one short pass: the light-mode gray palette still leaks into about ten Mantine components, the single reduced-motion rule needs an exact selector with !important and must not gate unmounts on transitionend, the 8% hover overlay can't simply replace the fill on filled controls, the dark danger button gets a white label at 2.65:1 by default, toast theming targets the wrong part, and the Read-as-null rule needs three client-side guards.

## Change since round 1

0 critical / 10 high / 35 medium / 48 low (93 findings) became 0 critical / 3 high / 14 medium / 39 low (56). None of the three highs is a missing decision. One is a regression from a round-1 fix (pill contrast) and two are build traps (gray leak, transitionend unmount), each with a one-line fix. Most of the lows are de-duplication, stale tags and PRD wording.

## Category verdicts

- Flow coverage — strong
- Token completeness — adequate
- Component coverage — strong
- State coverage — adequate
- Visual reference coverage — adequate
- Bloat & overspecification — adequate
- Inheritance discipline — strong
- Shape fit — strong

## Reviewer verdicts

- **Consistency review** (`review-consistency-r2.md`): This round's decisions are reflected in both spines, and neither contradicts them: no Read signal for Contributors anywhere, split Owner/Contributor sorts, read-only Done, Done marks Read, archived Items hidden with a 404 on the Archived page, Shared-open shows every Item, one global reduced-motion rule. Every FR/NFR citation checked says what the spine claims. What's left is mostly in the PRD and its addendum, which were only partly updated, plus one new internal contradiction in the lists-index order rule. Nothing is critical or high.
- **Buildability review** (`review-buildability-r2.md`): Buildable; one more short pass is recommended before architecture. Every Mantine API the spec cites exists and works as described (cssVariablesResolver, variantColorResolver, respectReducedMotion, withAutoCloseProgress, role on show(), Checkbox readOnly, useLongPress, .mantine-focus-auto, the dark slot mapping). What remains: the light gray palette still leaks into roughly ten components; CSS-only motion has two traps; the 8% overlay can't be a plain background on filled controls; and lastItemAddedAt contradicts "newest Item they can see".

## Findings by severity

### Critical (0)

### High (3)

**[Token completeness]** — MultiSelect pills are unreadable in dark mode (regression from F12) (§ DESIGN.md › Colors › Mantine mapping)
Pills use {colors.orange-1} fill with {colors.text} ink. Palette shades have no -dark twin, so the fill stays #FBE6DF while the ink resolves to #FBEDE6: 1.05:1. Pills appear in Add Item › List(s) and List settings › access list.
Fix: Add a role pair pill-bg #FBE6DF / pill-bg-dark #5A2E36 with {colors.text} ink (11.84 light, 9.77 dark) and a contrast row.

**[Buildability review]** — "Nothing falls back to Mantine's grey" isn't true in light mode (§ DESIGN.md › Colors › Mantine mapping)
Tooltip (gray-9 / gray-2), Skeleton (gray-3), Menu divider, Pill (gray-1), input border (gray-4), disabled input (gray-1), Checkbox border, Notification close, dimmed and placeholder all use gray-*. Only dark was replaced.
Fix: Replace theme.colors.gray with a warm 10-shade array: #FDF4F1, #F8EAE5, #F0D5C8, #E4CECA, #CDAFAF, #A88C8F, #7A565C, #5A2E36, #481D24, #2A1015.

**[Buildability review]** — transitionend / animationend never fire under the global reduced-motion rule (§ EXPERIENCE.md › Motion)
An unmount that waits for the transition leaves a 0-height card in the DOM, with its stack gap and focusable controls still in the Tab order.
Fix: "Unmount on a timer matching the duration (setTimeout 300), never on transitionend/animationend."

### Medium (14)

**[Token completeness]** — The Friends nav badge contradicts its token in dark mode (§ DESIGN.md › Components › Unread count badge; frontmatter unread-badge)
Prose says the Friends badge keeps its bordeaux ring in both modes (gold vs orange is 1.96:1); the token says ring-dark: 'none'. A consumer following the token ships a ringless gold badge on orange in dark mode.
Fix: Add components.unread-badge-on-top-bar with a {colors.bordeaux} ring in both modes (4.72:1 vs the bar) and drop the [ASSUMPTION].

**[Token completeness]** — Nav-link hover fails text contrast in light mode (§ DESIGN.md › nav-link; Colors › Hover and disabled)
Bordeaux at 8% over the orange bar gives #DC6B49; the 14px/700 bordeaux label is then 4.23:1 (resting 4.72).
Fix: Use a lightening hover on the bar in both modes, like Add item and avatar (cream 8% gives #EA7C58, 5.09:1).

**[Token completeness]** — The focus ring fails inside filled toasts (§ DESIGN.md › Focus ring, Toast)
The success toast carries Undo and every toast has a close button. The ink ring on the fill measures 2.07 (success, light), 1.70 (success, dark), 2.54 (error, light), 2.32 (error, dark), all under 3:1.
Fix: Inside toasts the ring uses the toast foreground ({colors.on-success} / {colors.on-danger}): 6.88 / 8.54 / 5.61 / 6.69. Add a contrast row.

**[State coverage]** — The Contributor lists-index order can't come from the named mechanism (D1 partial) (§ EXPERIENCE.md › State Patterns › Lists index order)
The rule is "the newest Item they can see (on Shared-limited, their own)"; the mechanism is one insert-only lastItemAddedAt on each List. That gives Shared-limited Contributors the newest Item anyone added, the leak D1 was meant to close.
Fix: Keep the List value for the Owner and Shared-open; order Shared-limited Contributors by their own newest Item. Leave storage to architecture.

**[Consistency review]** — PRD FR-19 still says everyone sees every Item (§ prd.md › FR-19)
After D8, the Owner's default view and every Contributor's view leave out archived Items (FR-29). A builder reading FR-19 alone would show archived Items on Shared-open Lists.
Fix: Write "all unarchived Items" in both bullets and point to FR-29.

**[Consistency review]** — The PRD addendum still says the states are fully independent (§ addendum.md › Decided at finalize)
§4.5 now says "mostly independent … marking Done also marks Read".
Fix: "Three flags, independent except that marking Done also marks Read (FR-27)."

**[Consistency review]** — The lists-index order rule contradicts itself for non-Owners (§ EXPERIENCE.md › State Patterns › Lists index order)
One insert-only List-level timestamp can't give "the newest Item they can see". On Shared-limited it orders by other people's Items; if the Owner archives or deletes the newest Item, a Contributor can no longer see it, yet the timestamp stays.
Fix: Owner: List value. Contributors: a per-viewer value (per-(List, author) on Shared-limited). State that "can see" means "could see when added".

**[Buildability review]** — The reduced-motion rule as worded won't stop Skeleton or Mantine transitions (§ EXPERIENCE.md › Motion › Reduced motion)
Skeleton animates ::after, which * doesn't match; Mantine class rules outrank *; Transition writes inline styles.
Fix: Give the rule verbatim with *, *::before, *::after and !important; state that resting styles are end states. Accept that the toast progress bar doesn't show.

**[Buildability review]** — The grid-template-rows collapse clashes with overflow: visible and the card gap (§ EXPERIENCE.md › Motion; DESIGN.md › Item card, Layout)
A 0fr track needs overflow: hidden, which clips the shadow and Done burst; a stack gap stays after collapse, so the stack jumps 6–8px on removal.
Fix: overflow: hidden only while data-motion is set; card spacing as padding-bottom inside the wrapper, not stack gap.

**[Buildability review]** — An 8-digit-hex overlay works only on transparent controls (§ DESIGN.md › Hover and disabled)
On danger, Add item, avatar and the selected chip, background-color replaces the fill; Mantine Button takes a single --button-hover.
Fix: Pre-mix in variantColorResolver: hover: color-mix(in srgb, var(--sl-danger), #481D24 8%), or the cream mix for bordeaux fills.

**[Buildability review]** — The dark danger button fails with Mantine's default label (§ DESIGN.md › Buttons, Mantine mapping)
Filled Buttons default to white; white on #F27A88 is 2.65:1 (recomputed; the reviewer said about 2.85). The resolver only handles filled orange.
Fix: Extend the resolver to color === 'danger': background var(--sl-danger), color var(--sl-on-danger), mixed hover.

**[Buildability review]** — Toast theming points at the wrong component and property (§ DESIGN.md › Toast; toast-*.progress)
The progress line is the progress selector of <Notifications>; opacity: .5 would override the paused hide; the check-circle icon circle uses --notification-color.
Fix: <Notifications classNames={{ progress }}> with a color-mix background, never opacity; add icon to the Notification classNames.

**[Buildability review]** — lastItemAddedAt (insert-only) contradicts "newest Item they can see" (§ EXPERIENCE.md › Lists index order)
Contributors never see archived Items, but an insert-only List value still counts them; Shared-limited needs a per-(List, User) value.
Fix: (a) Compute MAX(created_at) over viewer-visible Items, or (b) add an insert-only per-(List, User) value. (a) is simpler.

**[Buildability review]** — Read-as-null needs three client rules (§ EXPERIENCE.md › Foundation, Accessibility › Read privacy)
The Relay store survives sign-out/sign-in in the same tab; a service worker must not cache /graphql or /api/auth; optimistic responses must not invent isRead, and rendering must gate on === false vs null.
Fix: Fresh Relay Environment on every sign-in/out; SW caches static assets only; null Read means no signal.

### Low (39)

**[Flow coverage]** — FR-16, FR-25 and FR-28 are walked but never cited by ID (§ EXPERIENCE.md › UJ-9, UJ-10, IA ⋮ table)
Delete List, delete Item and the Item menu are covered in behaviour, but a traceability grep misses them.
Fix: Add the IDs in brackets where they're realised.

**[Flow coverage]** — UJ-6 step 7 describes an empty card stack (§ EXPERIENCE.md › UJ-6 step 7; Voice and Tone › M6)
With no accessible Lists the Profile shows M6 "No lists to peek at yet.", not an empty stack.
Fix: Say "the M6 empty state, since she can't access any of Dana's Lists yet".

**[Token completeness]** — The dark-resolution rule lists its exceptions incompletely (F10 partial) (§ DESIGN.md frontmatter components comment; Colors prose)
It says card.shadow-dark and the badge ring are the only explicit overrides, but button-add-item.hover cites hover-overlay-dark directly and palette shades and anchors never switch. That gap caused the pill bug.
Fix: One sentence: "Palette shades and anchors are fixed in both modes; a reference that already ends in -dark is literal."

**[Token completeness]** — A contrast row is mislabelled and two pairs are still missing (§ DESIGN.md › Colors contrast table)
"Link-preview text on preview 6.35 / 7.13" is the blue link on the panel; preview text is 13.13 / 12.12. Link on card (6.88 / 8.01) and danger text on page body (4.67 / 6.69) are still not stated.
Fix: Relabel the row and add the two rows.

**[Token completeness]** — The danger-label row keeps stale [ASSUMPTION] tags (§ DESIGN.md › contrast table)
on-danger / on-danger-dark now define exactly the assumed values.
Fix: Drop both tags.

**[Token completeness]** — Some token values are not values (§ DESIGN.md frontmatter (user-link, toast-*, unread-badge, hover-overlay))
user-link.decoration holds a sentence; toast progress says "at 50% opacity"; unread-badge.min-size duplicates {spacing.target-min}; hover-overlay is the only 8-digit alpha colour.
Fix: Split into decoration / decoration-hover, add progress-opacity: '0.5', cite {spacing.target-min}, and note the alpha format.

**[Token completeness]** — components.avatar and components.unread-dot are uncited (F24 partial) (§ DESIGN.md › Components › Avatar, Unread dot)
The rows describe the tokens by value only.
Fix: Cite the tokens.

**[Token completeness]** — Two dark input backgrounds (§ DESIGN.md › Mantine mapping; components.input)
The mapping justifies the focus border on dark-6 (12.12:1) while the token says surface-card (#3A1A20, 13.61:1). Both pass.
Fix: Pick one dark input background.

**[Component coverage]** — The Visibility icon is focusable but sits in a 32px slot (§ DESIGN.md › Visibility icon)
It has a tooltip on keyboard focus; every other icon control on phone uses {spacing.target-touch}.
Fix: Use the {components.icon-button} sizes, or make it non-focusable with an accessible name.

**[Component coverage]** — Two hover systems (§ DESIGN.md › Mantine mapping; Hover and disabled)
--mantine-color-default-hover = orange-0, while every product control uses the overlay. It's unclear which Select options and Menu items get.
Fix: State that default-hover covers Mantine-internal surfaces (Select/MultiSelect options) and product controls use the overlay.

**[State coverage]** — "The page header stays" is impossible on data-titled pages (D2 partial) (§ EXPERIENCE.md › Page load failed; DESIGN.md › Load-error state)
On the List page, Archived items and Profile, the header content comes from the failed query.
Fix: "Static page titles stay (Lists, Friends, Account, Admin); on data-titled pages the header area is part of the error state."

**[State coverage]** — Motion-end events never fire under the global reduced-motion rule (§ EXPERIENCE.md › Motion › Reduced motion)
If the Archive exit waits for transitionend to drop the card, the card never leaves.
Fix: One line: state changes must not depend on motion-end events.

**[State coverage]** — Empty-state surface lists omit Profile, Admin › Invite links and Add Item (§ EXPERIENCE.md › Component Patterns › Empty state; State Patterns › Empty)
M6, M7 and M8 have copy but aren't listed.
Fix: Add them, marking M7 and M8 inline.

**[Visual reference coverage]** — The new component rows have no visual reference (§ DESIGN.md › Components)
⋮ menu, Confirmation dialog, Load-error state, Page header back link, card stacks and User name link. Expected until mockups/ exists.
Fix: Cover them in the key-screen mocks.

**[Visual reference coverage]** — EXPERIENCE links color-themes-4.html without the superseded caveat (§ EXPERIENCE.md line 14)
DESIGN names the superseded parts; EXPERIENCE still points to it for unread card states, whose rows are the superseded flush/square ones.
Fix: Add "(flush layout and font sizes superseded; see DESIGN.md)".

**[Bloat & overspecification]** — Backend and implementation detail has spread into both spines (§ EXPERIENCE.md Foundation, State, A11y; DESIGN.md Mantine mapping)
Read as null, network-only, lastItemAddedAt, showToast(), useLongPress, grid-template-rows, cssVariablesResolver and others. These were approved, so this is a note only.
Fix: Keep each once (Foundation, tagged "for architecture") and refer back.

**[Bloat & overspecification]** — Some rules repeat across sections (§ Both spines)
Top-bar focus ring 4× in DESIGN; Read privacy in six places; Mantine ≥ 9.7 three times; Done flourish mechanics three times; the voice exception twice within 15 lines (F22 partial).
Fix: Keep one statement each and refer to it from the others.

**[Bloat & overspecification]** — DESIGN.md › Components carries behaviour (§ DESIGN.md › Avatar, Item card, Done checkbox read-only, Done flourish)
"Opens the avatar menu", "the card is not a control", aria-hidden markup, "CSS only, no library".
Fix: Trim DESIGN to appearance; leave the mechanics in EXPERIENCE.

**[Bloat & overspecification]** — A11y Floor and Layout & Spacing repeat px values next to tokens (§ EXPERIENCE.md › Accessibility Floor; DESIGN.md › Layout & Spacing)
40 / 32 / 28 / 24 restated; F31 fixed only Responsive.
Fix: Cite tokens only in EXPERIENCE.

**[Inheritance discipline]** — The Shared 404 row keeps a decided [ASSUMPTION] (§ EXPERIENCE.md › Shared 404)
Approved M9 copy ("Signed in: Back to your lists") has decided it.
Fix: Drop the tag.

**[Consistency review]** — FR-26 lists the ways to mark Read two different ways (§ prd.md › FR-26)
The first list leaves out the Item menu (FR-28).
Fix: Add "or from the Item menu (FR-28)" to the first bullet.

**[Consistency review]** — FR-24/FR-25 don't account for archived Items (§ prd.md › FR-24, FR-25, FR-29)
A Contributor author can't see, edit or delete their own Item once it is archived.
Fix: Add to FR-29: while an Item is archived, only the Owner can act on it.

**[Consistency review]** — FR-35 and FR-17 wording is stale (§ prd.md › FR-35, FR-17)
FR-35 says "a title and a URL" (the clarification also reads text); FR-17 says "a table … selecting a row opens the List" (only the name is a link).
Fix: FR-35: "a title, text and URL". FR-17: "a list of every List … the List name opens it", or add an FR-17 note in EXPERIENCE.

**[Consistency review]** — The PRD memlog doesn't record this round's PRD edits (§ prds/…/.memlog.md)
Read-null, archived Items hidden, the Friends glossary and the FR-35 clarification are logged only in the UX memlog.
Fix: Add a (change) entry to the PRD memlog.

**[Consistency review]** — The Friends nav badge contradicts its own token (§ DESIGN.md › Unread count badge)
Same as rubric §2 medium.
Fix: Add a nav-badge token whose ring stays bordeaux in both modes.

**[Consistency review]** — Avatar hover is in prose but not the token (§ DESIGN.md › Hover and disabled; components.avatar)
components.avatar has no hover; the "only explicit dark overrides" comment is out of date.
Fix: Add hover: '{colors.hover-overlay-dark}' to avatar and list the fixed-mode references in the comment.

**[Consistency review]** — M3's trigger is unclear on Shared-open Lists (§ EXPERIENCE.md › M3; Component Patterns › Empty state)
"None of theirs visible" would wrongly fire on a Shared-open List with other people's Items; the Empty-state row's CTA differs from M3.
Fix: M3 = "Contributor, the List shows no Items"; point the row at M2/M3 for the CTA.

**[Consistency review]** — Remove friend has no error toast (§ EXPERIENCE.md › Error toasts E7/E8)
S13 Remove friend is optimistic, but E7 covers request/accept/decline and E8 "Any delete".
Fix: Say that E8 covers Friend removal.

**[Consistency review]** — Terminology drift against the PRD (§ EXPERIENCE.md › intro term mapping)
"archive view" / "archived items button" and "Item menu" aren't mapped; Visibility levels are capitalised though the glossary is lowercase.
Fix: Add the two mappings; note capitalisation is the UI display form.

**[Consistency review]** — [ASSUMPTION] tags remain (21 in EXPERIENCE, 3 in DESIGN) (§ Both spines)
The memlog treats remaining assumptions as accepted and both Open Questions say None.
Fix: Remove the tags and keep the text, or mark them once as accepted defaults.

**[Buildability review]** — Who-reacted with a controlled Tooltip (§ EXPERIENCE.md › Who-reacted)
Once opened is passed, Tooltip ignores its events; the close of a long-press tooltip is unspecified.
Fix: One state drives all three; the tooltip stays open until the next tap or 3s.

**[Buildability review]** — auxclick also fires for the right button (§ EXPERIENCE.md › Links)
Context-menu "Open in new tab" fires neither click nor auxclick.
Fix: onAuxClick only when button === 1; context-menu opens don't mark Read (accepted).

**[Buildability review]** — The --sl-* variables are used but never listed (§ DESIGN.md › Mantine mapping)
cssVariablesResolver only declares variables; it doesn't set a background on html, body.
Fix: One --sl-{role} per semantic role; one body rule; the top bar re-scopes focus ring and hover overlay.

**[Buildability review]** — Nav-link hover in dark resolves to cream over the always-orange bar (§ DESIGN.md › nav-link)
It lightens in dark and darkens in light on the same orange.
Fix: Add a fixed-mode on-top-bar hover, like focus-ring-on-top-bar.

**[Buildability review]** — Theme colour keys default to shade 5 for filled variants (§ DESIGN.md › Colors frontmatter comments)
color="blue" gives #4A86B0, color="gold" gives #E8AE3A.
Fix: Reference blue.6 / gold.4 or the --sl-* role variables, never the bare key.

**[Buildability review]** — Dark input background (§ DESIGN.md › Inputs)
Mantine's dark input is dark-6; the token says surface-card.
Fix: Accept dark-6 or delete the background line.

**[Buildability review]** — The phone toast's 12px inset fights Mantine for 4px (§ DESIGN.md › Toast; EXPERIENCE.md › Responsive)
Mantine's container already insets 16px with max-width 440px.
Fix: Use the Mantine default container and drop the custom media query.

**[Buildability review]** — The Contributor checkbox can reuse Checkbox.Indicator (§ DESIGN.md › Done checkbox, read-only)
Same visual, no input, not focusable.
Fix: Name <Checkbox.Indicator checked={done} aria-hidden /> plus the hidden text.

**[Buildability review]** — The relative-time format has no upper bound (§ EXPERIENCE.md › Item card)
"12m", "2d"; nothing after a week or a year.
Fix: now / m / h / d up to 6d, then a short date (year if not current); exact timestamp in a title.

## Mechanical notes

- All 279 token references resolve; the `path.to.token` example in Foundation is inline code.
- Light/dark pairs: 32 light roles, 31 twins; unread-badge-ring has no twin by design. No orphan -dark keys. The only non-6-digit colours are hover-overlay / hover-overlay-dark (8-digit alpha).
- Unused tokens: typography h1–h3, spacing xs–xl, most rounded keys and supporting palette shades (acceptable as Mantine arrays); components.avatar is never cited.
- New failing pairs (recomputed): pill ink on orange-1 11.84 / 1.05; nav label on hovered bar 4.23 / 5.09; focus ring on success toast 2.07 / 1.70; on error toast 2.54 / 2.32; ringless Friends badge on the bar 1.96; white label on danger-dark 2.65.
- New passing pairs: Add item / avatar hover vs bar 3.80; gold on hovered bordeaux 7.44; danger hover label 6.06 / 7.15; primary disabled label about 1.8 / 2.2 (exempt as disabled).
- Stale [ASSUMPTION] tags: the Shared 404 signed-in link, the danger-label colours, the Friends badge. None contradicts a memlog decision.
- Every contrast figure in this report was recomputed with the WCAG 2.x relative-luminance formula.

## Reviewer files

- `review-rubric-r2.md`
- `review-consistency-r2.md`
- `review-buildability-r2.md`
- Round 1 (kept): `review-rubric.md`, `review-consistency.md`, `review-buildability.md`
