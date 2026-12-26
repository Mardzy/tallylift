import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { disabledOpacity, iconTileSize, tapTarget } from '../tokens';

export const listRowClassNames = { root: 'tl-ListRow' };

/** Where the divider starts: past the row's padding, and past the tile when there is one. */
const dividerInset = `calc(${tokens.spacingHorizontalL} + ${iconTileSize} + ${tokens.spacingHorizontalM})`;

const useRootBaseClassName = makeResetStyles({
  position: 'relative',
  display: 'block',
  '::after': {
    content: '""',
    position: 'absolute',
    bottom: tokens.spacingVerticalNone,
    right: tokens.spacingHorizontalNone,
    height: tokens.strokeWidthThin,
    backgroundColor: tokens.colorNeutralStroke2,
  },
  ':last-child::after': { display: 'none' },
});

const useStyles = makeStyles({
  // Atomic, not a reset class: a linked row's class goes into Fluent's Link, whose own reset class would replace ours.
  row: {
    display: 'flex',
    alignItems: 'center',
    columnGap: tokens.spacingHorizontalM,
    boxSizing: 'border-box',
    width: '100%',
    minHeight: tapTarget,
    paddingTop: tokens.spacingVerticalS,
    paddingBottom: tokens.spacingVerticalS,
    // Left and right, not paddingInline: Fluent's Link sets `padding: 0` on a button, which beats the logical property.
    paddingLeft: tokens.spacingHorizontalL,
    paddingRight: tokens.spacingHorizontalL,
    color: tokens.colorNeutralForeground1,
  },
  inset: { '::after': { left: tokens.spacingHorizontalL } },
  insetTile: { '::after': { left: dividerInset } },
  insetMirrored: { '::after': { left: tokens.spacingHorizontalNone, right: tokens.spacingHorizontalL } },
  insetTileMirrored: { '::after': { left: tokens.spacingHorizontalNone, right: dividerInset } },
  link: {
    textDecorationLine: 'none',
    // Fluent's Link colours :link and :visited; a row keeps the text colour.
    ':link': { color: tokens.colorNeutralForeground1 },
    ':visited': { color: tokens.colorNeutralForeground1 },
    ':hover': { textDecorationLine: 'none', backgroundColor: tokens.colorNeutralBackground1Hover },
    ':active': { backgroundColor: tokens.colorNeutralBackground1Pressed },
    ':disabled': {
      backgroundColor: tokens.colorTransparentBackground,
      color: tokens.colorNeutralForegroundDisabled,
      opacity: disabledOpacity,
    },
  },
  current: {
    backgroundColor: tokens.colorNeutralBackground1Selected,
    ':hover': { backgroundColor: tokens.colorNeutralBackground1Selected },
  },
  mirrored: { flexDirection: 'row-reverse', textAlign: 'right' },
  text: {
    display: 'flex',
    flexDirection: 'column',
    flexGrow: '1',
    // Shrinks to what the trailing buttons leave and breaks a word only when it cannot fit (break-word, not the shell's
    // anywhere, which would also cut ordinary words short in a tight row) (#823).
    minWidth: tokens.spacingHorizontalNone,
    overflowWrap: 'break-word',
    rowGap: tokens.spacingVerticalXXS,
  },
  // Fluent's Text sets its own text-align (start), so a mirrored row sets it on each line: a wrapped line is flush right too.
  textMirrored: { alignItems: 'flex-end', '& > *': { textAlign: 'right' } },
  secondary: { color: tokens.colorNeutralForeground2 },
  trailing: { flexShrink: '0', color: tokens.colorNeutralForeground2 },
  chevron: { color: tokens.colorNeutralForeground3 },
});

export function useListRowStyles(props: {
  hasTile: boolean;
  mirrored: boolean;
  current?: boolean;
  className?: string | undefined;
}) {
  const rootBase = useRootBaseClassName();
  const classes = useStyles();
  const inset = props.hasTile
    ? props.mirrored
      ? classes.insetTileMirrored
      : classes.insetTile
    : props.mirrored
      ? classes.insetMirrored
      : classes.inset;
  const row = mergeClasses(classes.row, props.mirrored && classes.mirrored);
  return {
    root: mergeClasses(listRowClassNames.root, rootBase, inset, props.className),
    link: mergeClasses(row, classes.link, props.current && classes.current),
    body: row,
    text: mergeClasses(classes.text, props.mirrored && classes.textMirrored),
    secondary: classes.secondary,
    trailing: classes.trailing,
    chevron: classes.chevron,
  };
}
