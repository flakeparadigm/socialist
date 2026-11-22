---
name: SociaList
description: 'Small self-hosted list-sharing PWA for one friend group. Mantine-based; this DESIGN.md specifies the brand layer on top of Mantine defaults. Orange Peel colour scheme, Nunito, Cards depth.'
status: final
updated: 2026-11-22
sources:
  - ../../prds/prd-socialist-2026-10-18/prd.md
  - ../../prds/prd-socialist-2026-10-18/addendum.md
colors:
  # Primary orange scale (index 5 = Burnt Peach #E9724C). Theme wiring: build-notes.md › Theming.
  orange-0: '#FDF4F1'
  orange-1: '#FBE6DF'
  orange-2: '#F7CCBF'
  orange-3: '#F3B39E'
  orange-4: '#EE9477'
  orange-5: '#E9724C'
  orange-6: '#CE6442'
  orange-7: '#B45638'
  orange-8: '#95462D'
  orange-9: '#773622'
  # Supporting gold scale (index 4 = Golden Pollen #FFC857). Unread badge, unread dot, Add Item text.
  gold-0: '#FFFAEB'
  gold-1: '#FFF3D1'
  gold-2: '#FFE7A8'
  gold-3: '#FFD97D'
  gold-4: '#FFC857'
  gold-5: '#E8AE3A'
  gold-6: '#C99428'
  gold-7: '#A07418'
  gold-8: '#7A5810'
  gold-9: '#553D0A'
  # Supporting blue scale (index 6 = Baltic Blue #255F85). Success and links.
  blue-0: '#EEF4F9'
  blue-1: '#D6E6F1'
  blue-2: '#B6D4EA'
  blue-3: '#8CC0E6'
  blue-4: '#6FA8D0'
  blue-5: '#4A86B0'
  blue-6: '#255F85'
  blue-7: '#1D4C6B'
  blue-8: '#163A52'
  blue-9: '#10283A'
  # Dark neutral scale (bordeaux-tinted, not blue-grey; built from the dark roles below).
  dark-0: '#FBEDE6'
  dark-1: '#E4CECA'
  dark-2: '#CDAFAF'
  dark-3: '#A88C8F'
  dark-4: '#5A2E36'
  dark-5: '#502830'
  dark-6: '#45222A'
  dark-7: '#3A1A20'
  dark-8: '#2A1015'
  dark-9: '#1D0B0F'
  # Palette anchors (imports/palette-reference.webp)
  bordeaux: '#481D24'
  cherry: '#C5283D'
  # ---- Semantic roles, light mode ----
  # Every colour role cited in prose or components resolves to its '-dark' twin under the dark scheme
  # (e.g. colors.text -> colors.text-dark). unread-badge-ring has no dark twin: the dark badge has no ring.
  # Palette shades and anchors are fixed in both modes; a reference that already ends in '-dark', or a
  # '*-on-top-bar' role, is literal. hover-overlay* are the only 8-digit #RRGGBBAA colours (8% alpha).
  page-body: '#FBE6DF'
  surface-card: '#FFFFFF'
  border: '#F0D5C8'
  text: '#481D24'
  text-dimmed: '#7A565C'
  top-bar: '#E9724C'
  wordmark: '#481D24'
  add-item-bg: '#481D24'
  add-item-text: '#FFC857'
  avatar-bg: '#481D24'
  avatar-text: '#FFC857'
  unread-badge: '#FFC857'
  unread-badge-text: '#481D24'
  unread-badge-ring: '#481D24'
  unread-dot: '#FFC857'
  unread-dot-ring: '#481D24'
  unread-wash: '#FFD2BC'
  unread-stripe: '#B45638'
  unread-border: '#F3B39E'
  done-fill: '#8A6A70'
  done-tick: '#FFFFFF'
  checkbox-border: '#7A565C'
  checkbox-bg: '#FFFFFF'
  success: '#255F85'
  on-success: '#FFFFFF'
  link: '#255F85'
  focus-ring: '#481D24'
  focus-ring-on-top-bar: '#481D24'
  card-hover: '#FDF4F1'
  hover-overlay: '#481D2414'
  hover-overlay-on-top-bar: '#FBEDE614'
  danger: '#C5283D'
  on-danger: '#FFFFFF'
  link-preview-bg: '#FDF4F1'
  link-preview-text: '#481D24'
  reaction-border: '#8A6A70'
  reaction-selected-border: '#B45638'
  reaction-selected-fill: '#FBE6DF'
  pill-bg: '#FBE6DF'
  # ---- Semantic roles, dark mode (same role -> same hue family) ----
  page-body-dark: '#2A1015'
  surface-card-dark: '#3A1A20'
  border-dark: '#5A2E36'
  text-dark: '#FBEDE6'
  text-dimmed-dark: '#CDAFAF'
  top-bar-dark: '#E9724C'
  wordmark-dark: '#481D24'
  add-item-bg-dark: '#481D24'
  add-item-text-dark: '#FFC857'
  avatar-bg-dark: '#481D24'
  avatar-text-dark: '#FFC857'
  unread-badge-dark: '#FFC857'
  unread-badge-text-dark: '#481D24'
  unread-dot-dark: '#FFC857'
  unread-dot-ring-dark: '#481D24'
  unread-wash-dark: '#5C2A20'
  unread-stripe-dark: '#EE9477'
  unread-border-dark: '#7A3A2A'
  done-fill-dark: '#A88C8F'
  done-tick-dark: '#2A1015'
  checkbox-border-dark: '#CDAFAF'
  checkbox-bg-dark: '#3A1A20'
  success-dark: '#8CC0E6'
  on-success-dark: '#10202C'
  link-dark: '#8CC0E6'
  focus-ring-dark: '#FBEDE6'
  focus-ring-on-top-bar-dark: '#481D24'
  card-hover-dark: '#45222A'
  hover-overlay-dark: '#FBEDE614'
  hover-overlay-on-top-bar-dark: '#FBEDE614'
  danger-dark: '#F27A88'
  on-danger-dark: '#2A1015'
  link-preview-bg-dark: '#45222A'
  link-preview-text-dark: '#FBEDE6'
  reaction-border-dark: '#A88C8F'
  reaction-selected-border-dark: '#EE9477'
  reaction-selected-fill-dark: '#3A1A20'
  pill-bg-dark: '#5A2E36'
typography:
  # Nunito (SIL OFL 1.1, variable), weights 400 / 600 / 700 / 800 / 900; emoji fall back to the platform emoji font.
  # Mantine size ramp only (xs 12, sm 14, md 16, lg 18, xl 20, headings); body default is sm (compact).
  wordmark:
    fontFamily: Nunito
    fontSize: 20px
    fontWeight: '900'
    letterSpacing: -0.4px
  wordmark-desktop:
    fontFamily: Nunito
    fontSize: 22px
    fontWeight: '900'
    letterSpacing: -0.4px
  wordmark-icon:
    fontFamily: Nunito
    fontWeight: '900'
    lineHeight: '1'
    letterSpacing: -0.2px
  page-title:
    fontFamily: Nunito
    fontSize: 22px
    fontWeight: '900'
    lineHeight: '1.25'
    letterSpacing: -0.2px
  h1:
    fontFamily: Nunito
    fontSize: 34px
    fontWeight: '800'
    lineHeight: '1.3'
  h2:
    fontFamily: Nunito
    fontSize: 26px
    fontWeight: '800'
    lineHeight: '1.35'
  h3:
    fontFamily: Nunito
    fontSize: 22px
    fontWeight: '800'
    lineHeight: '1.4'
  h4:
    fontFamily: Nunito
    fontSize: 18px
    fontWeight: '800'
    lineHeight: '1.45'
  body-md:
    fontFamily: Nunito
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.55'
  body-sm:
    fontFamily: Nunito
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.4'
  item-title:
    fontFamily: Nunito
    fontSize: 16px
    fontWeight: '700'
    lineHeight: '1.35'
  item-title-done:
    fontFamily: Nunito
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.35'
  list-title:
    fontFamily: Nunito
    fontSize: 16px
    fontWeight: '400'
  list-title-unread:
    fontFamily: Nunito
    fontSize: 16px
    fontWeight: '800'
  byline:
    fontFamily: Nunito
    fontSize: 14px
    fontWeight: '400'
  link-preview-title:
    fontFamily: Nunito
    fontSize: 14px
    fontWeight: '700'
    lineHeight: '1.35'
  meta:
    fontFamily: Nunito
    fontSize: 12px
    fontWeight: '400'
  button:
    fontFamily: Nunito
    fontSize: 14px
    fontWeight: '700'
    lineHeight: '1'
  badge:
    fontFamily: Nunito
    fontSize: 12px
    fontWeight: '800'
rounded:
  # Mantine radius scale; the default radius is sm (4px).
  xs: 2px
  sm: 4px
  md: 8px
  lg: 16px
  xl: 32px
  full: 9999px
  DEFAULT: 4px
spacing:
  # Mantine spacing scale.
  xs: 10px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 32px
  # Product-specific named tokens (from mockups/depth-directions-3.html)
  card-gap-mobile: 6px
  card-gap-desktop: 8px
  page-gutter-mobile: 8px
  content-max-width: 720px
  top-bar-height-mobile: 56px
  top-bar-height-desktop: 60px
  target-touch: 40px
  target-desktop: 32px
  target-min: 24px
  reaction-chip-height: 28px
  unread-dot-hit: 28px
  unread-dot-size: 12px
  unread-stripe-width: 4px
  checkbox-size: 20px
  avatar-size: 36px
components:
  # Colour references follow the dark-twin rule in the colors comment. Explicit fixed-mode values:
  # card.shadow-dark, unread-badge.ring-dark, unread-badge-on-top-bar.ring, button-add-item.hover,
  # avatar.hover, nav-link.hover, input.background-dark.
  top-bar:
    background: '{colors.top-bar}'
    height-mobile: '{spacing.top-bar-height-mobile}'
    height-desktop: '{spacing.top-bar-height-desktop}'
    focus-ring: '2px solid {colors.focus-ring-on-top-bar}'
  wordmark:
    color: '{colors.wordmark}'
    typography: '{typography.wordmark}'
  nav-link:
    color: '{colors.wordmark}'
    typography: '{typography.button}'
    radius: '{rounded.sm}'
    height-mobile: '{spacing.target-touch}'
    active-indicator: 'inset 0 -3px 0 {colors.wordmark}'
    hover: '{colors.hover-overlay-on-top-bar}'
  button-add-item:
    background: '{colors.add-item-bg}'
    foreground: '{colors.add-item-text}'
    hover: '{colors.hover-overlay-dark}'
    radius: '{rounded.sm}'
    typography: '{typography.button}'
    size-mobile: '{spacing.target-touch}'
  button-primary:
    background: '{colors.orange-5}'
    background-hover: '{colors.orange-4}'
    foreground: '{colors.bordeaux}'
    radius: '{rounded.sm}'
    typography: '{typography.button}'
    disabled-opacity: '0.5'
  button-outline:
    background: 'transparent'
    foreground: '{colors.text}'
    border: '1px solid {colors.text}'
    radius: '{rounded.sm}'
    typography: '{typography.button}'
    hover: '{colors.hover-overlay}'
    disabled-opacity: '0.5'
  button-danger:
    background: '{colors.danger}'
    foreground: '{colors.on-danger}'
    radius: '{rounded.sm}'
    typography: '{typography.button}'
  icon-button:
    foreground: '{colors.text-dimmed}'
    hover: '{colors.hover-overlay}'
    disabled-opacity: '0.5'
    radius: '{rounded.sm}'
    size-mobile: '{spacing.target-touch}'
    size-desktop: '{spacing.target-desktop}'
  avatar:
    background: '{colors.avatar-bg}'
    foreground: '{colors.avatar-text}'
    hover: '{colors.hover-overlay-dark}'
    radius: '{rounded.full}'
    size: '{spacing.avatar-size}'
  page-header:
    background: 'transparent'
    title: '{typography.page-title}'
    byline: '{typography.byline}'
    back-link: '{typography.byline}'
  user-link:
    foreground: '{colors.text}'
    fontWeight: '600'
    decoration: 'none'
    decoration-hover: 'underline'
  user-link-deleted:
    foreground: '{colors.text-dimmed}'
    fontWeight: '400'
  card:
    background: '{colors.surface-card}'
    border: '1px solid {colors.border}'
    radius: '{rounded.sm}'
    shadow: '0 1px 2px rgba(72,29,36,.10), 0 2px 8px rgba(72,29,36,.07)'
    shadow-dark: '0 1px 2px rgba(0,0,0,.45), 0 2px 8px rgba(0,0,0,.30)'
    hover-background: '{colors.card-hover}'
    overflow: 'visible'
  card-unread:
    background: '{colors.unread-wash}'
    border: '1px solid {colors.unread-border}'
    border-left: '{spacing.unread-stripe-width} solid {colors.unread-stripe}'
    radius: '{rounded.sm}'
  unread-dot:
    background: '{colors.unread-dot}'
    ring: '1.5px {colors.unread-dot-ring}'
    size: '{spacing.unread-dot-size}'
    hit-area: '{spacing.unread-dot-hit}'
    radius: '{rounded.full}'
  unread-badge:
    background: '{colors.unread-badge}'
    foreground: '{colors.unread-badge-text}'
    ring: 'inset 0 0 0 1px {colors.unread-badge-ring}'
    ring-dark: 'none'
    radius: '{rounded.sm}'
    min-size: '{spacing.target-min}'
    typography: '{typography.badge}'
  unread-badge-on-top-bar:
    background: '{colors.unread-badge}'
    foreground: '{colors.unread-badge-text}'
    ring: 'inset 0 0 0 1px {colors.bordeaux}'
    radius: '{rounded.sm}'
    min-size: '{spacing.target-min}'
    typography: '{typography.badge}'
  checkbox:
    border: '2px solid {colors.checkbox-border}'
    background: '{colors.checkbox-bg}'
    radius: '{rounded.sm}'
    size: '{spacing.checkbox-size}'
    hit-area-mobile: '{spacing.target-touch}'
    hit-area-desktop: '{spacing.target-desktop}'
  checkbox-done:
    background: '{colors.done-fill}'
    border: '{colors.done-fill}'
    tick: '{colors.done-tick}'
  done-flourish:
    particle-colors: '{colors.gold-4} {colors.orange-5} {colors.cherry}'
    particle-count: '10'
    duration-max: '800ms'
  reaction-chip:
    background: 'transparent'
    border: '1px solid {colors.reaction-border}'
    foreground: '{colors.text}'
    radius: '{rounded.sm}'
    height: '{spacing.reaction-chip-height}'
    hover: '{colors.hover-overlay}'
  reaction-chip-selected:
    background: '{colors.reaction-selected-fill}'
    border: '1px solid {colors.reaction-selected-border}'
    ring: 'inset 0 0 0 1px {colors.reaction-selected-border}'
    count-weight: '800'
  reaction-add:
    border: '1px dashed {colors.reaction-border}'
    foreground: '{colors.text-dimmed}'
    radius: '{rounded.sm}'
    height: '{spacing.reaction-chip-height}'
  link-preview:
    background: '{colors.link-preview-bg}'
    foreground: '{colors.link-preview-text}'
    border: '1px solid {colors.border}'
    radius: '{rounded.sm}'
    title: '{typography.link-preview-title}'
  item-link:
    foreground: '{colors.link}'
    typography: '{typography.meta}'
  toast-success:
    background: '{colors.success}'
    foreground: '{colors.on-success}'
    progress: '{colors.on-success}'
    progress-mix: '50%'
    radius: '{rounded.sm}'
  toast-error:
    background: '{colors.danger}'
    foreground: '{colors.on-danger}'
    progress: '{colors.on-danger}'
    progress-mix: '50%'
    radius: '{rounded.sm}'
  focus-ring:
    outline: '2px solid {colors.focus-ring}'
    offset: '2px'
  radio:
    border: '1px solid {colors.checkbox-border}'
    checked-background: '{colors.orange-5}'
    checked-dot: '{colors.bordeaux}'
  input:
    background: '{colors.surface-card}'
    background-dark: '{colors.dark-6}'
    border: '1px solid {colors.checkbox-border}'
    border-focus: '1px solid {colors.focus-ring}'
    placeholder: '{colors.text-dimmed}'
    radius: '{rounded.sm}'
  app-icon:
    background: '{colors.top-bar}'
    foreground: '{colors.wordmark}'
    typography: '{typography.wordmark-icon}'
---

# SociaList — Design Spine

Visual references (the spines win on any conflict): colour [`mockups/color-themes-4.html`](mockups/color-themes-4.html) (colour only); depth and layout [`mockups/depth-directions-3.html`](mockups/depth-directions-3.html); type [`mockups/typography-1.html`](mockups/typography-1.html); key screens applying every token, light and dark: [lists index](mockups/key-lists-index.html), [List page](mockups/key-list-page.html), [Add Item](mockups/key-add-item.html), [Friends + Profile](mockups/key-friends-profile.html), [List settings + delete](mockups/key-list-settings.html); wireframes in `imports/` (structure only). Behaviour: [`EXPERIENCE.md`](EXPERIENCE.md). Build: [`build-notes.md`](build-notes.md) (not a decision source; **the spines win**).

## Brand & Style

Opening a SociaList List should feel like opening a little gift. That is mood, not mechanism: nothing unwraps, nothing delays the user. The gift idea lives in colour (a warm orange crate, bordeaux ink, a gold tag for what's new) and in small action moments (mark Read, Done, archive, success).

Brand words: **Easy, Silly.** (A third word was left open.) Easy wins every tie: silliness belongs in empty states, success and error moments, illustrations and microcopy, never in the way of an action. Colours can be bright; the product is never loud or tacky. No multi-hue colour blocking, no full-screen animation.

The foundation is **Mantine** (EXPERIENCE.md › Foundation); this file is the brand layer for light and dark mode. Dark mode ships in v1 and follows the device.

**Icons:** [Phosphor Icons](https://phosphoricons.com) only, never mixed with another set (they replace the wireframes' Tabler-style icons). Regular weight unless noted.

| Icon | Used for |
|---|---|
| `list-checks` | Lists nav (`list` reads as a hamburger menu) |
| `users` | Friends nav |
| `lock` | Admin nav |
| `plus` (bold) | Add item, New list |
| `dots-three-vertical` (bold) | ⋮ menus |
| `eye-slash` | Private Visibility |
| `mailbox` | Shared-limited Visibility (Friends drop Items in) |
| `users-three` | Shared-open Visibility |
| `smiley` + small `plus` | Add reaction (the plus sits beside the smiley, vertically centred, not raised like a superscript) |
| `check` | Done tick |
| `check-circle` (fill) | Success toast |
| `x` | Close |
| `image` | Link-preview image placeholder |

**Illustration:** no large hero graphics.

- **Subject:** cats and monkeys with a party theme (not literal gifts).
- **Fills:** flat, from this palette only (orange, gold, cherry, bordeaux, blue, plus page and card neutrals); no gradients.
- **Outline:** white, sticker style, so **one set works in both modes**.
- **Size:** medium (about a third of a phone width), above the empty-state text; bigger than a spot icon, never full-screen.
- **Where:** empty states (except inline ones), the page load-error state and the shared 404.
- **v1:** generated SVG placeholders in this style.

**App icon and favicon:** no separate logo mark. The icon is the "SociaList" wordmark in `{typography.wordmark-icon}`, split onto two lines, **"Socia" / "List"**, left-aligned, `{colors.wordmark}` on `{colors.top-bar}`. One design for every icon size (PWA 512/192, apple-touch-icon, favicon); revisit only if it proves unreadable. Export as PNG or outlined SVG, not live text.

## Colors

Palette source: [`imports/palette-reference.webp`](imports/palette-reference.webp) (Golden Pollen #FFC857, Burnt Peach #E9724C, Intense Cherry #C5283D, Night Bordeaux #481D24, Baltic Blue #255F85). Orange is the main UI colour; the others support it.

One role, one hue family, in both modes (**role → hue parity**). A shade may shift between light and dark for contrast, but a role never changes family: if gold means "new" in dark mode, gold means "new" in light mode. Orange is the primary scale (shade 5 for filled controls in both modes). Gold and blue are supporting scales, used at `{colors.gold-4}` and `{colors.blue-6}`. The neutrals (`{colors.dark-0}` … `{colors.dark-9}` and Mantine's light greys) are warm and bordeaux-tinted, never Mantine's blue-grey. Dark-mode resolution follows the rule in the `colors` frontmatter comment.

| Role | Hue family | Light | Dark | Used for | Not used for |
|---|---|---|---|---|---|
| Brand / top bar | Orange | `{colors.top-bar}` #E9724C | #E9724C | Top bar, app icon, primary filled buttons | Text, the unread stripe (fails on the light wash; Contrast) |
| Page body | Orange tint / bordeaux base | `{colors.page-body}` #FBE6DF | #2A1015 | Page background between cards | — |
| Card surface | White / bordeaux | `{colors.surface-card}` #FFFFFF | #3A1A20 | Item and List cards, modals, inputs (light; dark inputs use `{colors.dark-6}`) | — |
| Text ink | Bordeaux | `{colors.text}` #481D24 | #FBEDE6 | All body text, headings, wordmark (light bar) | — |
| Dimmed text | Bordeaux, muted | `{colors.text-dimmed}` #7A565C | #CDAFAF | Bylines, meta, ⋮ and other icon buttons, Done titles | Primary content |
| Add Item | Bordeaux + gold text | `{colors.add-item-bg}` / `{colors.add-item-text}` | same | Add Item button, avatar | Other buttons |
| New / unread marker | Gold | `{colors.unread-badge}` #FFC857 | #FFC857 | Lists-index unread count badge, unread dot, Friends request badge | Fills on light surfaces without the bordeaux ring (Contrast) |
| Unread card | Orange wash + orange stripe | wash #FFD2BC, stripe `{colors.orange-7}` #B45638, border `{colors.orange-3}` #F3B39E | wash #5C2A20, stripe `{colors.orange-4}` #EE9477, border #7A3A2A | Unread Item cards only | Hover, selection |
| Done | Dimmed bordeaux (mauve) | `{colors.done-fill}` #8A6A70 | #A88C8F | Done checkbox fill | Success (Done is quiet and recedes) |
| Success + links | Blue | `{colors.success}` #255F85 | #8CC0E6 | Success toasts, links, Item URL line | Brand surfaces |
| Focus ring | Bordeaux ink | `{colors.focus-ring}` #481D24 | #FBEDE6 | Keyboard focus outline, input focus border. In the top bar: `{colors.focus-ring-on-top-bar}` #481D24 in both modes (Components › Focus ring) | — |
| Card hover | Orange tint / bordeaux | `{colors.card-hover}` #FDF4F1 | #45222A | Pointer hover or focus-within on cards | Touch |
| Hover overlay | Bordeaux / cream at 8% | `{colors.hover-overlay}` | `{colors.hover-overlay-dark}` | Hover on transparent controls (Hover and disabled). Top-bar nav links: `{colors.hover-overlay-on-top-bar}` (cream at 8%) in both modes, because the bar stays orange in dark mode | Filled controls (they get a pre-mixed hover) |
| Danger | Cherry | `{colors.danger}` #C5283D | #F27A88 | Delete buttons, error text, error toast | Decoration |
| Reaction chip | Mauve border; orange when yours | `{colors.reaction-border}` / `{colors.reaction-selected-border}` | #A88C8F / #EE9477 | Reaction chips | — |
| Pill | Orange tint / bordeaux | `{colors.pill-bg}` #FBE6DF, ink `{colors.text}` | #5A2E36, cream ink | MultiSelect pills | — |

The theme re-points Mantine's own neutrals, surfaces, placeholder, dimmed text, borders and link colour at these roles, so inherited components get the warm palette and keep their contrast (mapping: build-notes.md › Colour mapping).

**Hover and disabled.** Hex values for every hover: build-notes.md › Colour mapping.

- **Primary button** lightens to `{colors.orange-4}`.
- **Transparent controls** (outline, icon buttons, unselected chips, menu items) paint the 8% overlay, `{colors.hover-overlay}` (bordeaux) in light and `{colors.hover-overlay-dark}` (cream) in dark.
- **Top-bar nav links** use the cream overlay `{colors.hover-overlay-on-top-bar}` in both modes.
- **Filled controls** (danger, Add item, avatar, selected reaction chip) use their fill pre-mixed with the overlay colour at 8%, never the raw overlay (which would replace the fill). Bordeaux fills (Add item, avatar) mix cream in both modes, because a bordeaux overlay is invisible on bordeaux.
- **Disabled:** the resting style at 50% opacity, never Mantine grey.
- Rejected: Mantine's darker orange-6 primary hover (every orange darker than shade 5 fails with the bordeaux label).

Also rejected: faded-yellow unread rows; a gold Done checkbox (too loud); yellow success (moved to blue for meaning and contrast); multi-hue "louder" directions (Confetti Drawer, Parade Float).

**Contrast (WCAG 2.x, from [`mockups/color-themes-4.html`](mockups/color-themes-4.html) and [`mockups/depth-directions-3.html`](mockups/depth-directions-3.html)).** Targets: text 4.5:1; large text and UI parts 3:1. This table is the single source for ratios.

| Pair | Light | Dark |
|---|---|---|
| Text on page body | 11.84 | 15.51 |
| Text on card | 14.22 | 13.61 |
| Dimmed on card · input border (`{colors.checkbox-border}`) vs card | 6.34 | 7.67 |
| Dimmed / ⋮ on page body (off-card page headers) | 5.28 | 8.74 |
| Bordeaux on the bar: wordmark (large), primary button label, checked radio dot, Add Item button vs bar, top-bar focus ring, Friends badge ring | 4.72 | 4.72 |
| White label on orange (rejected for the primary button and the radio dot) | 3.01 | 3.01 |
| Primary fill (`{colors.orange-5}`) vs page body (accepted: the bordeaux label identifies the button) | 2.51 | 5.89 |
| Checked radio fill (`{colors.orange-5}`) vs card | 3.01 | 5.17 |
| Cream focus ring on the bar (rejected) | — | 2.63 |
| Gold badge vs bar without its ring | 1.96 | 1.96 |
| Add Item gold text on bordeaux · badge text on gold | 9.24 | 9.24 |
| Badge boundary vs card (bordeaux ring in light; gold fill in dark) | 14.22 | 10.12 |
| Gold alone vs white card (why light needs the ring) | 1.54 | — |
| Text on unread wash | 10.29 | 10.16 |
| Meta text on wash | 4.59 | 5.73 |
| Link on wash | 4.98 | 5.98 |
| Stripe vs wash (the unread indicator) | 3.51 | 5.06 |
| Orange-5 vs light wash (rejected as the stripe) | 2.18 | — |
| Stripe vs card | 4.85 | 6.78 |
| Unread wash vs card (perceptual only, not a WCAG pair) | 1.38 | 1.34 |
| Checkbox border vs wash | 4.59 | 5.73 |
| Link on preview | 6.35 | 7.13 |
| Preview text on preview | 13.13 | 12.12 |
| Link on card | 6.88 | 8.01 |
| Pill text on pill (`{colors.pill-bg}`) | 11.84 | 9.77 |
| Pill vs input (no 3:1 needed: the pill's label carries it) | 1.20 | 1.24 |
| Unselected chip border vs wash / card | 3.47 / 4.80 | 3.77 / 5.05 |
| Selected chip border vs wash / card | 3.51 / 4.85 | 5.06 / 6.78 |
| Hovered selected chip: ink · border | 10.25 · 3.50 | 10.98 · 5.47 |
| Done fill vs card · tick on fill | 4.80 · 4.80 | 5.05 · 5.76 |
| Focus ring vs card | 14.22 | 13.61 |
| Nav label on hovered bar (`{colors.hover-overlay-on-top-bar}`) | 5.09 | 5.09 |
| Focus ring in toasts (success · error) | 6.88 · 5.61 | 8.54 · 6.69 |
| Ink focus ring in toasts, rejected (success · error) | 2.07 · 2.54 | 1.70 · 2.32 |
| Primary label on hover (`{colors.orange-4}`) | 6.19 | 6.19 |
| Toast text on success · toast vs body | 6.88 · 5.73 | 8.54 · 9.12 |
| Danger text on card · on page body · button label on danger fill | 5.61 · 4.67 · 5.61 | 5.87 · 6.69 · 6.69 |
| Danger button label on its hover | 6.06 | 7.15 |
| White label on dark-mode danger (rejected; dark uses `{colors.on-danger}`) | — | 2.65 |
| Add Item / avatar on hover: gold text · fill vs bar | 7.44 · 3.80 | 7.44 · 3.80 |
| Dark input (`{colors.dark-6}`): text · placeholder | — | 12.12 · 6.83 |
| `{colors.border}` vs white (rejected as a field border) | 1.39 | — |

The unread wash only supports (1.38:1 vs card, and soft on the light page body); the stripe and the gold dot carry unread. On the light wash the gold dot reads mostly as its bordeaux ring; this is accepted because other dot colours looked wrong.

## Typography

**Nunito** (SIL OFL 1.1, one variable file; weights 400 / 600 / 700 / 800 / 900) for everything, on Mantine's size ramp; emoji fall back to the platform emoji font. The `typography` tokens hold sizes and weights. Rules they don't capture:

- **Even sizes only:** all text uses the Mantine ramp; no 13px or 15px one-offs.
- **Body default** is `{typography.body-sm}` (the app is compact).
- **Never set body copy below 14px.** 12px is for meta lines only; Nunito is slightly narrow at that size.
- **Item titles clamp at 2 lines.**
- **Done titles** use `{typography.item-title-done}`, struck through, in `{colors.text-dimmed}`.
- **User names** inside a byline or meta line are SemiBold (600) links, `{components.user-link}`, at the surrounding size.

| Token | Use |
|---|---|
| `{typography.page-title}` | Off-card page header ("Lists", "Bob's list", "Friends") |
| `{typography.h4}` | Section heads inside a page (Friends › Requests / Sent / Friends, Admin › Invite links / Users) |
| `{typography.item-title}` | Every Item title, read or unread |
| `{typography.item-title-done}` | Done Item titles |
| `{typography.list-title}` / `{typography.list-title-unread}` | List names on the lists index; bold means the List has Unread Items |
| `{typography.byline}` | Bylines ("By Bob"), the Archived items back link |
| `{typography.meta}` | Meta line ("Added by Alice · 12m"), URL line |
| `{typography.link-preview-title}` | Link-preview title |
| `{typography.button}` | Buttons, nav labels |
| `{typography.badge}` | Unread count badge |
| `{typography.body-sm}` / `{typography.body-md}` | Body text / the empty-state line |
| `{typography.wordmark}` / `{typography.wordmark-desktop}` | Top-bar wordmark, phone / desktop |
| `{typography.wordmark-icon}` | App icon |

Rejected: Mantine system stack (shape varies by platform, so the icon has no fixed form), Fredoka + Figtree, Outfit, Bricolage Grotesque + DM Sans, Lilita One + Atkinson Hyperlegible.

## Layout & Spacing

The layout keeps Mantine's default spacing scale and breakpoints. Density is **compact, but every control is comfortably targetable**.

- **Targets:** nothing smaller than `{spacing.target-min}` (WCAG 2.5.8). Icon buttons, the focusable Visibility icon, checkbox hit areas and nav links: `{spacing.target-touch}` on touch, `{spacing.target-desktop}` on desktop pointers. Reaction chips: `{spacing.reaction-chip-height}`. Unread dot: a `{spacing.unread-dot-hit}` hit area around the `{spacing.unread-dot-size}` dot.
- **Top bar:** full width, `{spacing.top-bar-height-mobile}` / `{spacing.top-bar-height-desktop}`. Order: wordmark · nav (Lists, Friends, Admin) · flexible gap · Add item · avatar. Desktop adds a thin bordeaux divider (35% opacity) after the wordmark.
- **Content column:** single column. Phone: `{spacing.page-gutter-mobile}` side gutter, cards nearly edge to edge. Desktop: centered, `{spacing.content-max-width}` wide.
- **Card stack:** only the page colour showing through separates cards: `{spacing.card-gap-mobile}` on phone, `{spacing.card-gap-desktop}` on desktop. The gap belongs to the card. No dividers between cards.
- **Item card anatomy:** checkbox (everyone; read-only for Contributors) · content column (title line with unread dot, URL line, link preview, meta line, reaction row) · ⋮ (only when the User has options). The checkbox and ⋮ align to the top of the title line; titles wrap to at most 2 lines rather than truncating to one. An unrendered control takes **no space**; the content column grows to fill it.
- **List card anatomy** (lists index, Profile): name + byline · unread badge (Owner) · Visibility icon (Owner) · ⋮ (Owner). Non-owned rows have no trailing controls and reserve no space; the name and byline fill the width.

Breakpoint behaviour (icon-only nav, icon-only Add item, full-screen modals) is in EXPERIENCE.md › Responsive & Platform.

## Elevation & Depth

**Cards** depth: each Item and List row is its own small package on the peach page. Cards have a 1px `{colors.border}` border and a soft **bordeaux-tinted** shadow, `{components.card.shadow}`, never a grey one. Dark mode uses a deeper neutral shadow (`{components.card.shadow-dark}`) because a tint is invisible on bordeaux.

**Page headers are not cards.** The page title, byline, page ⋮ and page actions ("+ New list") sit directly on `{colors.page-body}` so they can't be mistaken for an Item. No divider line under the header; the gap before the first card separates them.

Overlays (Modal, Menu, Popover, Tooltip, Notifications) use Mantine's default shadows with the themed surfaces. Only the toast has a heavy shadow. Rejected: the flat-list option (one sheet with dividers).

## Shapes

The default radius `{rounded.sm}` (**4px**) applies to cards (including unread cards), buttons, inputs, chips, badges, link previews, preview images, toasts and modals. Slightly square: it reads as a crate, not a bubble. The unread stripe is the card's own left border and follows the corner. Reaction chips are 4px rectangles, not pills. Only the avatar and the unread dot are round (`{rounded.full}`).

## Components

Inherited from Mantine with only the theme values applied (build: build-notes.md › Theming): Modal, Menu, Popover, Tooltip, TextInput, PasswordInput, Select, MultiSelect, Radio, Loader, Skeleton, Notifications. Product components:

| Component | Token(s) | Visual rule not captured by the token |
|---|---|---|
| Top bar | `{components.top-bar}`, `{components.wordmark}`, `{components.nav-link}` | Orange in both modes. Nav links: Phosphor icon + label; the current page's link has the bottom inset bar. Focus: Focus ring. |
| Add item button | `{components.button-add-item}` | Plus icon (Icons) + label; a square icon-only button on the smallest screens. |
| Avatar | `{components.avatar}` | Initials only; no photo uploads in v1. Hover: Colors › Hover and disabled. |
| Buttons | `{components.button-primary}`, `{components.button-outline}`, `{components.button-danger}`, `{components.icon-button}` | Primary label always bordeaux, never white. Outline is the secondary button (for example, "+ New list"). Loading shows Mantine's in-button loader. Hover and disabled: Colors › Hover and disabled. |
| Item card | `{components.card}` | List cards, Friends rows, Profile Lists and Admin rows use the same frame (one card stack everywhere, no tables). Pointer hover or focus-within tints the surface to `{colors.card-hover}`; unread cards keep their wash; touch gets no hover tint. |
| List card | `{components.card}`, `{typography.list-title}`, `{typography.list-title-unread}` | Anatomy: Layout & Spacing. |
| Unread Item card | `{components.card-unread}` | The stripe is the card's left border. Two adjacent unread Items are two separate cards, each with its own stripe. |
| Unread dot | `{components.unread-dot}` | At the start of the title line, inside its invisible hit area. |
| Unread count badge | `{components.unread-badge}`, `{components.unread-badge-on-top-bar}` | Square-ish. Light: bordeaux inset ring (gold alone fails on white). Dark: no ring; the gold fill carries the boundary. The Friends nav badge uses the on-top-bar variant, whose `{colors.bordeaux}` ring carries the boundary on the orange bar in both modes; it sits right after the icon, inside the link. |
| Done checkbox (Owner) | `{components.checkbox}`, `{components.checkbox-done}` | Checked: the tick icon (Icons); the title takes the Done treatment (Typography). |
| Done checkbox, read-only (Contributor) | same | Same box, tick and Done title as the Owner's, in both states; no hover or press styling. |
| Done flourish | `{components.done-flourish}` | Particles stay within about the card's height; the checkbox settles into the quiet mauve fill. |
| Item title / link | `{typography.item-title}`, `{components.item-link}` | On link Items, the title is the link: ink, no underline until hover or focus. The URL line below is underlined, with a single-line ellipsis. |
| Link preview | `{components.link-preview}` | Image thumbnail left (76×50 phone, 104×64 desktop, 4px radius); title clamps at 2 lines; domain in meta. No preview data: plain link, no panel. |
| Reaction chip | `{components.reaction-chip}`, `{components.reaction-chip-selected}`, `{components.reaction-add}` | Emoji at `md` (16px) + count at `sm` (14px). Add-reaction uses its icon pair (Icons). Picker: Mantine Popover, emoji in a row or grid at chip size. Native Unicode emoji, no custom pack in v1 (candidate packs for later: [`.working/research-animal-emoji.md`](.working/research-animal-emoji.md)). |
| Visibility icon | `{components.icon-button}` sizes | One icon per level (Icons), in `{colors.text-dimmed}`; icon-button sizes because it is focusable. On lists index Owner rows and the List page header. |
| Toast | `{components.toast-success}`, `{components.toast-error}` | Mantine Notification, bottom-right, with an auto-close progress line. Everything in the toast (text, close button, icon on a transparent background) uses the toast foreground; the progress line is that foreground at 50% over the fill (decorative, no ratio required). Success: the success icon (Icons), bold text; error mirrors it. Undo is an outline button in the toast foreground. Phone: Mantine's default container (build: build-notes.md › Toasts). Focus: Focus ring. |
| Inputs | `{components.input}` | TextInput, PasswordInput and MultiSelect at Mantine size `sm`. The border uses `{colors.checkbox-border}`, because `{colors.border}` is too faint to identify a field (Contrast). Error text and border in `{colors.danger}`. |
| Empty state | — | Centered medium illustration, one short line in `{typography.body-md}`, optional primary button. Sits on the page body, not in a card. Inline empty states (inside a modal or a page section) have no illustration: just the line and optional button. |
| Load-error state | `{components.button-primary}` | The empty-state layout replaces the page content: medium illustration, one playful line, a "Try again" primary button. Header parts that stay: EXPERIENCE.md › State Patterns. |
| Skeleton | — | Mantine Skeleton (animated) shaped like the cards it replaces, inside real card frames. Fill: light per build-notes.md › Colour mapping (gray-3); dark `{colors.border-dark}` #5A2E36. |
| Page header | `{components.page-header}` | Off-card; Visibility icon and page ⋮ trailing. Sub-pages (Archived items) put a back link "← {List name}" above the title, in ink. |
| User name link | `{components.user-link}`, `{components.user-link-deleted}` | At the surrounding text size; underline on hover and focus, none at rest; never blue (blue is reserved for Item links). A deleted author shows as plain "deleted user", not a link. |
| ⋮ menu | `{components.icon-button}` | Mantine Menu; the trigger is the ⋮ icon (Icons) in `{colors.text-dimmed}`. Delete (or Remove friend, Delete user) comes last, after a divider, in `{colors.danger}`. |
| Modal | — | Mantine Modal with the default overlay. Header: title + close × (Icons); no Cancel button. Save/submit right-aligned under the fields. Phone full-screen: Save stays in the flow under the fields (no sticky bar). |
| Radio | `{components.radio}` | Visibility radio group. Checked: orange fill with a bordeaux inner dot (Mantine's white dot fails, Contrast); unchecked border = the input border. |
| Inline warning | — | Plain `{colors.text}` text with a bold lead-in ("Heads up:"); no icon, no fill. |
| Confirmation dialog | `{components.button-outline}`, `{components.button-danger}` | Mantine Modal: plain title (no emoji), one or two lines of body text, buttons right-aligned, with Cancel left of the danger button. |
| Focus ring | `{components.focus-ring}` | On every focusable element under keyboard focus (`:focus-visible`). Inside the top bar (wordmark, nav, Add item, avatar): `{colors.focus-ring-on-top-bar}` in both modes, because the bar stays orange in dark mode and a cream ring fails on it. Inside toasts: the toast foreground, `{colors.on-success}` / `{colors.on-danger}`, because the ink ring fails there (Contrast). |
| App icon | `{components.app-icon}` | Brand & Style › App icon. |

## Do's and Don'ts

| Do | Don't |
|---|---|
| Keep each role in one hue family across light and dark | Swap a role's hue between modes (for example, gold badge in dark, orange in light) |
| Carry unread with the 3:1 stripe + gold dot; the wash only supports | Rely on the wash alone (1.38:1) or a gold fill without its ring |
| Let Done's resting state recede: mauve fill, dimmed struck title (the sparkle is the only celebration) | Leave Done in gold, green or bright fills |
| Use blue for success and links | Use yellow or orange for success |
| Put page headers straight on the page body | Wrap the page header in a card |
| 4px `sm` radius everywhere, including unread cards | Pills for chips, or square unread cards |
| Bordeaux-tinted card shadows on light | Grey shadows, gradients |
| Flat-colour cats and monkeys at medium size, white sticker outline | Large hero graphics, gradients in illustrations |
| Keep every control ≥24px (40px touch / 32px desktop where possible) | Shrink targets to hit "compact" |
| Bright colour in small, meaningful places | Multi-hue colour blocks, confetti backgrounds |

## Open Questions

None.
