---
name: SociaList build notes
status: final
updated: 2026-11-22
sources:
  - ./DESIGN.md
  - ./EXPERIENCE.md
  - ../../prds/prd-socialist-2026-10-18/prd.md
---

# SociaList — Build Notes

Implementation guidance gathered during UX review, for the architecture and build steps; not a UX decision source. Each note says how to deliver a rule that `DESIGN.md` or `EXPERIENCE.md` states. If a note here conflicts with either spine, the spine wins and this file is corrected.

## Theming (Mantine)

| Setting | Value / rule |
|---|---|
| `primaryColor` / `primaryShade` | `'orange'` / `{ light: 5, dark: 5 }`. `theme.colors.orange` = `{colors.orange-0}` … `{colors.orange-9}` (index 5 = #E9724C). |
| Supporting arrays | `theme.colors.gold` = `{colors.gold-0}` … `{colors.gold-9}`; `theme.colors.blue` = `{colors.blue-0}` … `{colors.blue-9}`. |
| Bare-key trap | `primaryShade` 5 applies to every `theme.colors` key, so filled variants of a bare `'gold'` / `'blue'` give #E8AE3A / #4A86B0. Components reference `gold.4` / `blue.6` (or the `--sl-*` role variables), never the bare key. |
| `theme.colors.dark` | `{colors.dark-0}` … `{colors.dark-9}` (bordeaux-tinted), replacing Mantine's blue-grey dark array. `gray` is replaced too (Colour mapping). |
| Fonts | `theme.fontFamily` and `theme.headings.fontFamily` = `Nunito, <emoji fallbacks>, sans-serif`. Ship one variable file with weights 400, 700, 800, 900. `theme.fontSizes` and `theme.headings.sizes` stay at Mantine defaults. |
| Body size | `theme.components.Text.defaultProps.size = 'sm'` and `body { font-size: var(--mantine-font-size-sm) }` (Mantine defaults both to `md`). |
| Radius / spacing / breakpoints | `theme.radius`, `theme.spacing`, `theme.breakpoints` at Mantine defaults; `theme.defaultRadius = 'sm'`. |
| Colour scheme | `defaultColorScheme: 'auto'` (follows `prefers-color-scheme`); no toggle. |
| Reduced motion | `theme.respectReducedMotion: true` (plus the global rule in Reduced motion). |
| Role variables | `cssVariablesResolver` emits one `--sl-{role}` per semantic colour role (light/dark) from the DESIGN frontmatter. It only declares variables, so one rule sets `body { background-color: var(--sl-page-body) }`. The top bar re-scopes `--sl-focus-ring` and `--sl-hover-overlay` to the `*-on-top-bar` values; toasts re-scope `--sl-focus-ring` (Toasts). |
| Focus ring | `focusRing: 'auto'`; override `.mantine-focus-auto:focus-visible` outline to `var(--sl-focus-ring)`, replacing Mantine's orange ring. |
| `variantColorResolver` | Filled orange returns the bordeaux label #481D24 (Mantine `autoContrast` would pick white, 3.01:1). `color === 'danger'` returns `background: var(--sl-danger)`, `color: var(--sl-on-danger)` and the pre-mixed hover (Colour mapping); Mantine's default white label on #F27A88 would be 2.65:1. |
| Card hover | Gate the card hover tint on `@media (hover: hover)`. |
| Button loading | Mantine Button `loading` prop. |

## Colour mapping

Mantine's own neutrals, body surface, placeholder, dimmed text, default borders and link colour are re-pointed at the DESIGN roles, so inherited components (Modal, Menu, Popover, Tooltip, Select, pills, Skeleton) wear the warm palette and keep their contrast. Mantine surfaces use `{colors.surface-card}` while the page behind them is `{colors.page-body}`; filled orange takes a bordeaux label and danger fills an `{colors.on-danger}` label (`variantColorResolver`, Theming); body text defaults to 14px (Theming › Body size). Mantine `gray` and `dark` arrays are replaced by warm arrays; these overrides cover what the arrays can't.

- `theme.colors.gray` = `0 #FDF4F1, 1 #F8EAE5, 2 #F0D5C8, 3 #E4CECA, 4 #CDAFAF, 5 #A88C8F, 6 #7A565C, 7 #5A2E36, 8 #481D24, 9 #2A1015`. Checked uses: Tooltip white on gray-9 17.75:1; Mantine black on dark-mode gray-2 15.06:1; Menu hover and Pill text on gray-1 12.12:1; dimmed (gray-6) 6.34:1 on card / 5.28:1 on page body; Skeleton gray-3 is decorative; the disabled input on gray-1 is exempt.
- `--mantine-color-body` = `{colors.surface-card}` (#FFFFFF / #3A1A20), because Mantine also uses it for Modal, Popover, Menu and Paper. The page colour is the custom `--sl-page-body` = `{colors.page-body}`.
- `--mantine-color-placeholder` = `{colors.text-dimmed}` in both modes (gray-5 is 3.08:1 on white; Mantine's dark-3 on dark-6 is 4.50:1, a fail; #CDAFAF is 6.83:1).
- Light: `--mantine-color-default-hover` = `{colors.orange-0}`, `--mantine-color-dimmed` = `{colors.text-dimmed}`, `--mantine-color-default-border` = `{colors.border}`. `--mantine-color-default-hover` (orange-0 light, dark-5 dark) covers Mantine-internal surfaces only (Select/MultiSelect options, default-variant internals); every product control uses the overlay hover rule (DESIGN › Colors › Hover and disabled).
- `--mantine-color-anchor` = `{colors.link}`.
- Input (`--input-bd`) and Checkbox borders = `{colors.checkbox-border}` (gray-4 would be 2.03:1, below 3:1).
- Checkbox `color` / `iconColor` = `{colors.done-fill}` / `{colors.done-tick}`.
- Input background per `{components.input}`: `{colors.surface-card}` light, `{colors.dark-6}` dark. Input focus border = `{colors.focus-ring}` (14.22:1 on white, 12.12:1 on dark-6; orange-5 would give 3.01:1).
- MultiSelect pills = `{colors.pill-bg}` fill, `{colors.text}` ink.
- Primary hover = `{colors.orange-4}` #EE9477 (bordeaux label 6.19:1). Mantine's default darker orange-6 hover gives 3.74:1 and every darker orange fails, so it is rejected.
- Nav-link hover on the orange bar = `{colors.hover-overlay-on-top-bar}` (cream at 8%) in both modes: the hovered bar is #EA7C58 and the label stays at 5.09:1 (a bordeaux overlay would give #DC6B49 and 4.23:1).
- Pre-mixed hovers for filled controls (never the raw 8% overlay, which would replace the fill):
  - Danger light: `color-mix(in srgb, var(--sl-danger), #481D24 8%)` = #BB273B, white label 6.06:1. Dark: `color-mix(in srgb, var(--sl-danger), #FBEDE6 8%)` = #F38390, #2A1015 label 7.15:1.
  - Bordeaux fills (Add item, avatar), both modes: `color-mix(in srgb, #481D24, #FBEDE6 8%)` = #562E34, gold text 7.44:1, 3.80:1 vs the bar.
  - Selected reaction chip: #EDD6D0 light (ink 10.25:1, orange border 3.50:1); #492B30 dark (cream 10.98:1, border 5.47:1).
  - Transparent controls paint `--sl-hover-overlay` (8-digit `{colors.hover-overlay}` / `{colors.hover-overlay-dark}`) directly.

## Toasts

- Mantine Notifications with `withAutoCloseProgress` and the default `autoClose` (needs the version in Versions).
- Every toast goes through one shared `showToast()` helper that passes `role: 'status'` (Mantine defaults to `role="alert"`).
- Fills through the Notification `classNames`: root background, text, close button, and `icon` (transparent background, icon in `{colors.on-success}` / `{colors.on-danger}`).
- The progress line is the `progress` part of `<Notifications classNames={{ progress }}>`, not a Notification part: `background-color: color-mix(in srgb, var(--sl-on-success) 50%, transparent)` (`--sl-on-danger` for errors). Rendered: #92AFC2 / #4E7089 on success (light / dark), #E2939E / #8E454E on error. Never use `opacity`, so Mantine's paused hide (`opacity: 0`) still works.
- Re-scope `--sl-focus-ring` to the toast foreground inside toasts.
- Phone: Mantine's default Notifications container (16px inset, max-width 440px).

## Forms & inputs

- Visibility in List settings: Mantine `Radio.Group`.
- Contributor Done checkbox: not a Checkbox. Render the box and tick as an `aria-hidden` span, not focusable, plus visually hidden "Done" / "Not done" text in the card. No hover, press or flourish handlers.
- Owner Done checkbox: Mantine Checkbox, label "Done: {title}" (colours in Colour mapping).

## Motion implementation

- CSS only, no motion library.
- Archive exit and Unarchive/Undo insert: a `grid-template-rows` collapse/expand wrapper around each card (`0fr` ↔ `1fr`).
- The wrapper gets `overflow: hidden` (with `min-height: 0` on the track child) only while `data-motion="enter|exit"` is set; cards themselves keep `overflow: visible` so the shadow and Done burst are unclipped at rest.
- Card spacing is `padding-bottom` inside the wrapper (`{spacing.card-gap-mobile}` / `{spacing.card-gap-desktop}`), not a stack `gap`, so the gap collapses with the card.
- Done burst: about 10 absolutely positioned spans with CSS keyframes, ≤800ms (`{components.done-flourish}`).
- Exiting nodes (Archive exit wrapper, Done particles) unmount on a timer matching the duration (`setTimeout`, e.g. 300ms), never on `transitionend` / `animationend`. State changes never depend on motion-end events.

## Reduced motion

- `theme.respectReducedMotion: true` plus **one** global rule, verbatim:
  `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }`
- `::after` covers the Skeleton shimmer; `!important` beats Mantine class rules and Transition's inline styles. No per-component overrides, no JS gate.
- Every animated element's resting style is its end state: entering cards rest visible; only the burst particles rest at `opacity: 0`, so with animation off they never appear.
- The Archive wrapper snaps closed at once; the same unmount timer removes it.
- Known side effect: the toast progress bar doesn't show.

## Data & privacy (Relay, service worker, Read null)

- The backend returns Read state as `null` for anyone but the List's Owner.
- The client treats `isRead === null` as "no Read signal": gate unread rendering on `isRead === false`, never on falsiness.
- Contributor optimistic responses never set `isRead`.
- Create a fresh Relay Environment on every sign-in and sign-out.
- The List page and lists index fetch `network-only` (skeleton on every visit; the true server order on each load).
- Service worker caches only static assets: `navigateFallbackDenylist` and no runtime caching for `/graphql` and `/api/*`.

## Ordering queries

- The server owns every sort order; the client never sorts in render.
- Lists-index order (newest visible Item per viewer, EXPERIENCE › State Patterns) is computed in the query, so no stored per-List field is required; architecture may cache it.

## Link opening & mark-Read events

- Fire mark-Read on `click`, and on `auxclick` only when `event.button === 1` (middle-click).
- Defer the mark-Read motion until `visibilitychange` reports the tab visible again. If the tab is still visible about 300ms after the click (Ctrl/Cmd/middle-click, background-tab open), play the motion at once.

## Reactions long-press

- Who-reacted on touch: `useLongPress` driving a controlled Tooltip; closes on the next tap anywhere or after 3s.
- Suppress the click that follows a long-press (it must not toggle the reaction).
- Chip CSS `-webkit-touch-callout: none; user-select: none`; prevent `contextmenu`.

## Share target

- Web App Manifest `share_target` with method **GET**; params `title`, `text`, `url` in the query string.
- The post-sign-in `redirect` parameter (share route and every other route) must be a same-origin path.

## Versions

- Mantine: the latest version at implementation start, **≥ 9.7** (for `withAutoCloseProgress` on toasts).
