---
name: token-lookup
description: Find the Fluent UI design token for a raw CSS value (px size, hex colour, font weight) before writing a style. Use whenever a style needs a colour, spacing, font size, radius, stroke or shadow.
---

# Token lookup

TallyLift styles use Fluent tokens only (`AGENTS.md`, Code rule 2). To find the token for a value:

```sh
node .claude/skills/token-lookup/lookup.mjs 13px 6px "#616161" 600
```

It prints exact matches, else the nearest token in each family (spacing, font size, line height, radius).

- Pick by meaning first: `colorNeutralForeground3` for secondary text, `colorPaletteRedForeground1` for an error, not
  whichever token happens to share the hex value.
- 13 px and 15 px text have no token: use `fontSizeBase200` (12 px) or `fontSizeBase300` (14 px), and
  `fontSizeBase400` (16 px).
- Spacing: `spacingHorizontal*` for left and right, `spacingVertical*` for top, bottom and gaps in a column. The ramp is
  2, 4, 6, 8, 10, 12, 16, 20, 24, 32 px (`XXS`, `XS`, `SNudge`, `S`, `MNudge`, `M`, `L`, `XL`, `XXL`, `XXXL`).
- No token within a few px (48 px and 56 px tap targets, the bottom bar's height): add a named constant to
  `src/ui/tokens.ts` and use that.
