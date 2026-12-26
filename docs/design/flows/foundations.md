# Foundations: tokens, components and shared states

Shared rules of the restyle spec ([README.md](README.md)): the token plan and the decisions behind the `src/ui/` components and the five states every screen draws. Every feature follows these. The values and the components themselves are documented in Storybook (`pnpm storybook`): **Docs > Tokens** has every token value computed from the theme, in light and dark; **Docs > Foundations** has the buttons rules, the component list and the shared states; each component's page is under **ui**. This file keeps the decisions and their reasons.

## Token plan

All colours are set once, in `src/theme.ts`, as values of Fluent v9 tokens; components only ever use `tokens.*`. The page background is also set on `colorNeutralBackground3`, so legacy pages match.
Fluent token names are the contract; the values are the look. Role by role, the colours are on the Tokens page (**Docs > Tokens > Colour**).

### Colour

- **One accent, green**: deep teal (`#0b6e58`) in light, mint (`#43d3a4`) in dark, with dark text on the mint. Reason:
  Paul picked this look on 2026-12-26 (#885).
- **The screen title sits on a tinted band** (`colorBrandBackground2`: soft mint in light, navy in dark), and the
  content is a rounded sheet over it. The light theme has no dark header. Reason: it gives every screen a clear top.
- **Danger is red and always has an icon**, so an error never reads as the accent.
- **Strokes are for dividers.** `colorNeutralStroke1` is 1.55:1 on white, so an input's boundary also uses Fluent's
  own input styling (underline and fill), never the stroke alone.
- **Selected segments are neutral**, not the accent. Reason: the accent is kept for the one primary action.
- **High contrast**: Fluent's high-contrast theme is used as is when `forced-colors` is active.
- **Contrast**: the three neutral text colours pass 4.5:1 on the surface, the page background and the hover surface
  (light tertiary was darkened from `#6e7781` for that); accent text passes on the surface and page background; each
  status colour passes on its own status background. Status text is not used on the hover surface (light warning is
  4.37:1 there). A unit test checks exactly these pairs.

### Icon tiles

Ten tile colours from Fluent's palette: nine are in `iconTileColours` today, and lavender (the AI coach's) is specified here and not yet in the code. The tile is `colorPalette<Name>BorderActive`, which Fluent lightens in dark
mode, so the glyph flips with the theme: `colorNeutralForegroundInverted` (white in light, `#0b0f17` in dark, set in
`appTheme`). Marigold is light in both themes, so its glyph is always `colorNeutralForeground1Static`. Reason: white
glyphs on six of the dark tiles fall under 3:1, and a dark glyph passes on all ten; tokens only, no pinned hex. A unit
test checks every tile and glyph pair is at least 3:1 in both themes.

The More menu rows do not use these colours: each has a soft accent circle (`colorBrandBackground2`, glyph
`colorBrandForeground1`), so the menu reads as one list. Colour is kept for what it names, such as a session.

The tiles and their glyph colours are on **Docs > Tokens > Icon tiles**. Which tile each row and session uses:

| Tile | App rows | Sessions (today's `SESSION_COLOUR`) |
|---|---|---|
| red | Train | Pull A, unknown sessions |
| blue | Profile | Push A |
| green | Results | Push B |
| orange | Exercises | Legs |
| purple | Splits | |
| yellow | Quick add | Pull B |
| slate | Settings | Reviews |
| pink | About | |
| teal | GitHub sync | |
| lavender (not yet in `iconTileColours`) | AI coach (4.63:1 light, 7.81:1 dark) | |

### Type

Barlow for text, Barlow Condensed for numbers (weights, reps, timer), both bundled as today. Sizes come from Fluent's
typography components, never a `fontSize`.

Sizes come from Fluent's typography components: `Title2` in Barlow Condensed for a screen title, `Subtitle1` in Barlow Condensed bold for a section header, `Body1` and `Body1Strong` for rows, `Caption1` for secondary text, and `Title2` in Barlow Condensed for weight, reps and the timer. The sizes are on **Docs > Tokens > Type**.

Reason: Fluent's ramp already has every step the screens need, and the 13 and 15 px sizes in legacy code round to it.

### Size and space

Radius, spacing, stroke, elevation, motion, tap target, bars, breakpoints and widths are on **Docs > Tokens > Size and space**. The decisions:

- **Elevation is flat**: lists and cards use a stroke, no shadow; menus and toasts `shadow8`; sheets and dialogs `shadow16`.
- **Motion**: `durationFast` for presses, `durationNormal` for sheets, both with `curveEasyEase`; none under `prefers-reduced-motion`.
- **Values with no Fluent token** are named constants in `src/ui/tokens.ts`.

### Buttons

Paul's rules (one height for every button, 12 px between buttons, 20 px before the action row, a full-width primary under 420 px, labelled icon-only buttons) are on **Docs > Foundations** and in the [`Button`](../../../src/ui/Button/Button.stories.tsx) stories. Reason for the full-width primary: thumb reach, and long translations wrap instead of truncating.

## Components

`src/ui/` is #41's B2 library, built to this plan: generic, no domain words, no data, all text through props. The list, with what each is built on and where it is used, is on **Docs > Foundations**.

What each component replaces from the old code:

| Component | Replaces |
|---|---|
| `Button` | ad hoc buttons, `AddButton` in `Page.tsx` |
| `ActionRow` | button rows in sheets and forms |
| `TitleBar` | `components/Header.tsx` |
| `SectionHeader` | section headings |
| `ListGroup`, `ListRow` | cards in `Page.tsx` `useCards` |
| `IconTile` | session header bands |
| `EmptyState` | per-screen empty text |
| `SkeletonRows` | `Loaded.tsx` spinners |
| `Segmented` | theme, units, filters |
| `Stepper` | weight and reps steppers |
| `Sheet` | `components/sheetStyles.ts` |
| `ConfirmDialog` | `ConfirmDialog.tsx` |
| Navigation | the bar in the old `Shell.tsx` |
| Toast (Fluent `Toaster`, #41 B1) | `toast.tsx` |
| Message bar (Fluent `MessageBar`) | inline errors |

- **Navigation** is `NavBar`, `NavRail` and `NavSidebar` on Fluent `Link`, not `TabList`: every item is a real link with `aria-current`, so it opens in a new tab and works with the hash routes.
- **List rows**: icon tile, title, optional secondary text, optional trailing value; a chevron only when the row navigates. Dividers inset from the tile.
- **Title bar**: large title, up to two icon actions on the trailing side (a `…` menu when there are more), Back on the leading side when there is a parent. Compact (one line, `Subtitle1`) in phone landscape.

## Shared states

Every screen draws the same five states: loading, empty, error, offline (sync on) and normal. Each is a story under **ui > Shared states**, and **Docs > Foundations** says what each shows.
