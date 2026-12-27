// Values with no Fluent token, as named constants (Code rule 2), and the colours of the nine icon tiles.
// Everything else in a styles file is a Fluent token. Lengths are CSS strings so a styles file can use them as is.
import { tokens } from '@fluentui/react-components';

/** The smallest height and width of anything the thumb presses. */
export const tapTarget = '48px';
export const buttonHeight = '48px';
/** The AI coach composer's corner: half a one-row pill (a 48 px button, 4 px padding and 1 px border each side). */
export const composerRadius = '29px';
export const bottomBarHeight = '56px';
/** The CSS variable the bottom bar writes its real height to (its inset included), see `useBarHeight` in the shell. */
export const barHeightVar = '--tl-bar-height';
/**
 * Room the bottom bar takes, for whatever sits above it: the bar's measured height, since a larger system font makes it
 * taller than `bottomBarHeight`. Until it is measured: that height and the bottom inset.
 */
export const bottomBarSpace = `var(${barHeightVar}, calc(${bottomBarHeight} + env(safe-area-inset-bottom)))`;
/**
 * How far the toast sits below its default top edge (16 px): a title bar is at least 64 px tall (a 48 px tap target and 8 px
 * above and below), so the toast starts under it with a gap. The status bar's inset is added in CSS (`useToasterStyles`).
 */
export const toastTopOffset = 56;
export const railWidth = '80px';
export const sidebarWidth = '240px';
/** From here the navigation is a rail instead of a bottom bar. */
export const breakpointMedium = '600px';
/** Narrower than this, a long title takes its own line in the title bar, under Back and the actions. */
export const breakpointNarrow = '480px';
/** More characters than this make a title long for a narrow title bar. */
export const longTitle = 18;
/** On the smallest phones, under `breakpointTiny`, a word this long is enough to make the title long. */
export const longTitleWord = 9;
export const breakpointTiny = '360px';
/** From here the navigation is a sidebar and list and detail sit side by side. */
export const breakpointLarge = '1024px';
/** A phone held sideways: too short for the set table and the entry stacked, under the width where list and detail split. */
export const phoneLandscape = `(orientation: landscape) and (max-height: 500px) and (width < ${breakpointLarge})`;
/** From here the AI coach panel sits beside the content instead of over it. */
export const breakpointWide = '1440px';
/** The AI coach side panel. */
export const chatPanelWidth = '400px';
/** The AI coach's drawers sit above the bottom bar, which has its own layer until the new shell (#85) lands. */
export const chatLayer = 100;
export const contentMaxWidth = '720px';
/** Under this width an action row stacks its buttons. */
export const compactActionRowMax = '420px';
/** The display face for numbers and headlines. */
export const numberFont = '"Barlow Condensed", sans-serif';
/** The tallest a bottom sheet grows: never into the status bar (#871). Its gesture bar padding is inside this. */
export const sheetMaxHeight = 'min(95dvh, calc(100dvh - env(safe-area-inset-top)))';
/** The tallest a centred dialog grows. Centring splits the spare height evenly, so both sides need the larger inset. */
export const dialogMaxHeight =
  'min(95dvh, calc(100dvh - 2 * max(env(safe-area-inset-top), env(safe-area-inset-bottom))))';
/** The tallest the AI coach's split card's list of sessions grows before it scrolls inside the card. */
export const splitCardMaxHeight = '40dvh';
/** The tallest the AI coach's batch card's list of changes grows before it scrolls inside the card. */
export const batchCardMaxHeight = '25dvh';
export const iconTileSize = '32px';
export const listPaneWidth = '360px';
export const detailMaxWidth = '960px';
/** The tallest the crash screen's diagnostics box grows before it scrolls. */
export const diagnosticsMaxHeight = '192px';
/** Stories only: a short scroll box and the tall filler inside it, to show a sticky child sticking. */
export const storyScrollHeight = '240px';
export const storyFillerHeight = '480px';

/** The nine icon-tile backgrounds. Fluent lightens each in dark mode. */
export const iconTileColours = {
  red: tokens.colorPaletteRedBorderActive,
  blue: tokens.colorPaletteBlueBorderActive,
  green: tokens.colorPaletteGreenBorderActive,
  orange: tokens.colorPaletteDarkOrangeBorderActive,
  purple: tokens.colorPalettePurpleBorderActive,
  yellow: tokens.colorPaletteMarigoldBorderActive,
  slate: tokens.colorPaletteSteelBorderActive,
  pink: tokens.colorPalettePinkBorderActive,
  teal: tokens.colorPaletteTealBorderActive,
} as const;

export type IconTileColour = keyof typeof iconTileColours;

/** Every tile colour, in display order. */
export const ICON_TILE_COLOURS = Object.keys(iconTileColours) as IconTileColour[];

/** The glyph on a tile: white in light and near black in dark (from the theme), except on yellow, which is always dark. */
export const iconTileGlyphs: Record<IconTileColour, string> = {
  red: tokens.colorNeutralForegroundInverted,
  blue: tokens.colorNeutralForegroundInverted,
  green: tokens.colorNeutralForegroundInverted,
  orange: tokens.colorNeutralForegroundInverted,
  purple: tokens.colorNeutralForegroundInverted,
  yellow: tokens.colorNeutralForeground1Static,
  slate: tokens.colorNeutralForegroundInverted,
  pink: tokens.colorNeutralForegroundInverted,
  teal: tokens.colorNeutralForegroundInverted,
};

/** How faint a row that can't be used yet looks. Fluent has no opacity token. */
export const disabledOpacity = 0.5;
