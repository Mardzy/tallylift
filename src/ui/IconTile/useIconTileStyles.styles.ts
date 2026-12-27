import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { iconTileColours, iconTileGlyphs, iconTileSize, type IconTileColour } from '../tokens';

export const iconTileClassNames = { root: 'tl-IconTile' };

const useRootBaseClassName = makeResetStyles({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: '0',
  width: iconTileSize,
  height: iconTileSize,
  borderRadius: tokens.borderRadiusLarge,
  fontSize: tokens.fontSizeBase400,
  // The colour names a session: keep it in Windows high contrast.
  '@media (forced-colors: active)': { forcedColorAdjust: 'none' },
});

const useStyles = makeStyles({
  accent: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
    borderRadius: tokens.borderRadiusCircular,
  },
  red: { backgroundColor: iconTileColours.red, color: iconTileGlyphs.red },
  blue: { backgroundColor: iconTileColours.blue, color: iconTileGlyphs.blue },
  green: { backgroundColor: iconTileColours.green, color: iconTileGlyphs.green },
  orange: { backgroundColor: iconTileColours.orange, color: iconTileGlyphs.orange },
  purple: { backgroundColor: iconTileColours.purple, color: iconTileGlyphs.purple },
  yellow: { backgroundColor: iconTileColours.yellow, color: iconTileGlyphs.yellow },
  slate: { backgroundColor: iconTileColours.slate, color: iconTileGlyphs.slate },
  pink: { backgroundColor: iconTileColours.pink, color: iconTileGlyphs.pink },
  teal: { backgroundColor: iconTileColours.teal, color: iconTileGlyphs.teal },
});

export function useIconTileStyles(props: { color: IconTileColour | 'accent'; className?: string | undefined }) {
  const base = useRootBaseClassName();
  const classes = useStyles();
  return mergeClasses(iconTileClassNames.root, base, classes[props.color], props.className);
}
