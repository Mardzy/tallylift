# Foundations: tokens, components and shared states

Shared rules of the restyle spec ([README.md](README.md)): the token plan, the `src/ui/` components and the five states every screen draws. Every feature follows these.

## Token plan

All colours are set once, in `src/theme.ts`, as values of Fluent v9 tokens; components only ever use `tokens.*`.
Fluent token names are the contract; the GitHub-like values are the look.

### Colour

| Role | Light | Dark | Fluent v9 token |
|---|---|---|---|
| Page background | `#f6f8fa` | `#010409` | `colorNeutralBackground2` (and `Background3`, so legacy pages match) |
| Surface (cards, list groups, bars) | `#ffffff` | `#0d1117` | `colorNeutralBackground1` |
| Surface hover, pressed | `#f0f3f6` | `#161b22` | `colorNeutralBackground1Hover`, `…Pressed` |
| Text | `#1f2328` | `#f0f6fc` | `colorNeutralForeground1` |
| Secondary text | `#59636e` | `#9198a1` | `colorNeutralForeground2` |
| Tertiary text | `#656d76` | `#7d8590` | `colorNeutralForeground3` |
| Stroke | `#c8d1da` | `#3d444d` | `colorNeutralStroke1` |
| Divider | `#e1e6eb` | `#262c36` | `colorNeutralStroke2` |
| Accent | `#c21f26` | `#c9302c` | `colorBrandBackground` (ramp built from it) |
| Text on accent | `#ffffff` | `#ffffff` | `colorNeutralForegroundOnBrand` |
| Accent text, links | `#b41c22` | `#ff8182` | `colorBrandForeground1`, `colorBrandForegroundLink` |
| Success | `#1a7f37` | `#3fb950` | `colorStatusSuccessForeground1` |
| Warning | `#9a6700` / `#fff8c5` | `#d29922` / `#2b2111` | `colorStatusWarningForeground1` / `Background1` |
| Danger | `#a40e26` / `#ffebe9` | `#ffa198` / `#2d1214` | `colorStatusDangerForeground1` / `Background1` |
| Selected segment | fill `#1f2328`, text `#ffffff` | fill `#f0f6fc`, text `#0d1117` | `colorNeutralBackgroundInverted`, `colorNeutralForegroundInverted` |
| Focus ring | `#0969da` | `#4493f8` | `colorStrokeFocus2` |

- **One accent, TallyLift red**, a little darker than today's `#d7262d` (4.99:1 with white) for margin: 5.97:1 light,
  5.33:1 dark. Reason: one accent is the GitHub look, and today each session repaints the whole header.
- **Session colours become icon-tile colours**; the coloured header band goes. `sessionTheme()` returns the one app
  theme for every session. Reason: the colour still identifies the session, without repainting the screen.
- **Danger is darker than the accent and always has an icon**, so an error never reads as the accent.
- **Strokes are for dividers.** `colorNeutralStroke1` is 1.55:1 on white, so an input's boundary also uses Fluent's
  own input styling (underline and fill), never the stroke alone.
- **Selected segments are neutral**, not the accent. Reason: the accent is kept for the one primary action.
- **High contrast**: Fluent's high-contrast theme is used as is when `forced-colors` is active.
- **Contrast**: the three neutral text colours pass 4.5:1 on the surface, the page background and the hover surface
  (light tertiary was darkened from `#6e7781` for that); accent text passes on the surface and page background; each
  status colour passes on its own status background. Status text is not used on the hover surface (light warning is
  4.37:1 there). A unit test checks exactly these pairs.

### Icon tiles

Ten tile colours from Fluent's palette. The tile is `colorPalette<Name>BorderActive`, which Fluent lightens in dark
mode, so the glyph flips with the theme: `colorNeutralForegroundInverted` (white in light, `#0d1117` in dark, set in
`appTheme`). Marigold is light in both themes, so its glyph is always `colorNeutralForeground1Static`. Reason: white
glyphs on six of the dark tiles fall under 3:1, and a dark glyph passes on all ten; tokens only, no pinned hex. A unit
test checks every tile and glyph pair is at least 3:1 in both themes.

| Tile | Fluent palette | App rows | Sessions (today's `SESSION_COLOUR`) |
|---|---|---|---|
| red | `Red` | Train | Pull A, unknown sessions |
| blue | `Blue` | Profile | Push A |
| green | `Green` | Results | Push B |
| orange | `DarkOrange` | Exercises | Legs |
| purple | `Purple` | Splits | |
| yellow | `Marigold` | Quick add | Pull B |
| slate | `Steel` | Settings | Reviews |
| pink | `Pink` | About | |
| teal | `Teal` | GitHub sync | |
| lavender | `Lavender` | AI coach (4.63:1 light, 7.81:1 dark) | |


### Type

Barlow for text, Barlow Condensed for numbers (weights, reps, timer), both bundled as today. Sizes come from Fluent's
typography components, never a `fontSize`.

| Use | Fluent component |
|---|---|
| Screen title | `Title3` (24/32) |
| Section header | `Subtitle2` (16/22) in `colorNeutralForeground2` |
| Row title, body | `Body1` (14/20); `Body1Strong` for emphasis |
| Row secondary text, hints | `Caption1` (12/16) |
| Weight and reps in the entry, timer | `Title2` (28/36) in Barlow Condensed |

Reason: Fluent's ramp already has every step the screens need, and the 13 and 15 px sizes in legacy code round to it.

### Size and space

| What | Value | Token |
|---|---|---|
| Radius | 6 (controls), 12 (cards, list groups), 16 (sheets, dialogs) | `borderRadiusLarge`, `borderRadius2XLarge`, `borderRadius3XLarge` |
| Spacing | 4, 8, 12, 16, 20, 24 | `spacing…XS`, `S`, `M`, `L`, `XL`, `XXL` |
| Divider, stroke | 1 px | `strokeWidthThin` |
| Elevation | Flat: lists and cards use a stroke, no shadow; menus and toasts `shadow8`; sheets and dialogs `shadow16` | `shadow8`, `shadow16` |
| Motion | `durationFast` for presses, `durationNormal` for sheets; none under `prefers-reduced-motion` | `duration…`, `curveEasyEase` |
| Tap target | 48 px minimum | `tapTarget` in `src/ui/tokens.ts` |
| Icon tile | 32 px square | `iconTileSize` in `src/ui/tokens.ts` |
| Button height | 48 px for every button | `buttonHeight` in `src/ui/tokens.ts` |
| Bars | Bottom bar 56 px, rail 80 px wide, sidebar 240 px wide | `src/ui/tokens.ts` |
| Breakpoints | 600, 1024 px | `src/ui/tokens.ts` |
| Single-column max width | 720 px | `src/ui/tokens.ts` |
| List pane, detail max width | 360 px, 960 px | `listPaneWidth`, `detailMaxWidth` in `src/ui/tokens.ts` |

### Buttons

Paul's rules, as one component (`src/ui/Button`):

- **One height, 48 px, for every button.** The primary action differs by colour (`appearance="primary"`), never by
  size. No oversized buttons.
- **12 px between buttons** (`spacingHorizontalM` / `spacingVerticalM`), side by side or stacked.
- **20 px between content and its action row** (`spacingVerticalXL`).
- **Under 420 px the primary is full width** and the secondary drops to a text button beneath it, still 48 px tall.
  Reason: thumb reach, and long translations wrap instead of truncating.
- Icon-only buttons are 48 × 48 and always have an `aria-label` from `strings.ts`.

## Components

`src/ui/` is #41's B2 library, built to this plan. Generic: no domain words, no data, all text through props.

| Component | Fluent base | Replaces | Used by |
|---|---|---|---|
| `Button` | `Button` | ad hoc buttons, `AddButton` in `Page.tsx` | every screen |
| `ActionRow` | – | button rows in sheets and forms | every form, sheet, dialog |
| `TitleBar` | – | `components/Header.tsx` | every screen |
| `SectionHeader` | `Subtitle2` | section headings | lists, Settings, Profile |
| `ListGroup`, `ListRow` | – | cards in `PhoneSession.tsx`, `Page.tsx` `useCards` | More, Settings, Splits, Exercises, Results, Profile |
| `IconTile` | – | session header bands | `ListRow`, session rows |
| `EmptyState` | – | per-screen empty text | Train, Results, Exercises, Splits |
| `SkeletonRows` | `Skeleton` | `Loaded.tsx` spinners | every list while loading |
| `Segmented` | `ToggleButton` group | theme, units, filters | Settings, Wizard |
| `Stepper` | `SpinButton` | weight and reps steppers | Train entry, slot edit |
| `Sheet` | `Drawer` (bottom) under 600 px, `Dialog` from 600 px | `components/sheetStyles.ts` | Train, filters, pickers |
| `ConfirmDialog` | `Dialog` | `ConfirmDialog.tsx` | every destructive action |
| `ListDetail` | – | – | Results, Exercises, Splits, Train from 1024 px |
| Navigation: `NavBar`, `NavRail`, `NavSidebar` | `Link` (not `TabList`: every item is a real link with `aria-current`, so it opens in a new tab and works with the hash routes) | the bar in the old `Shell.tsx` | the shell (`src/app/shell/`) |
| Toast | Fluent `Toaster` | `toast.tsx` | #41 B1; top of the screen, with a real Undo |
| Message bar | Fluent `MessageBar` | inline errors | offline, sync, validation, AI coach errors |

- **List rows**: icon tile, title, optional secondary text, optional trailing value; a chevron only when the row
  navigates. Dividers inset from the tile.
- **Title bar**: large title, up to two icon actions on the trailing side (a `…` menu when there are more), Back on
  the leading side when there is a parent. Compact (one line, `Subtitle1`) in phone landscape.

## Shared states

Every screen draws the same five states, from the components above:

| State | Shows |
|---|---|
| Loading | `SkeletonRows` in the screen's own layout, never a full-screen spinner |
| Empty | `EmptyState` with one action (Train: Build my split; Results: Go to Train) |
| Error | `MessageBar` (danger) with Try again |
| Offline (sync on) | `MessageBar` (warning): changes are saved and sync later |
| Normal | The screen |
