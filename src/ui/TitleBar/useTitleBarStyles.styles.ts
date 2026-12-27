import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { breakpointNarrow, breakpointTiny, numberFont, tapTarget } from '../tokens';
import type { TitleFit } from './titleFit';

export const titleBarClassNames = {
  root: 'tl-TitleBar',
  back: 'tl-TitleBar__back',
  title: 'tl-TitleBar__title',
  actions: 'tl-TitleBar__actions',
};

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  alignItems: 'center',
  columnGap: tokens.spacingHorizontalS,
  minHeight: tapTarget,
  paddingTop: tokens.spacingVerticalS,
  paddingBottom: tokens.spacingVerticalS,
  paddingInline: tokens.spacingHorizontalS,
  color: tokens.colorNeutralForeground1,
  // The title band. It reaches the edges of its column.
  backgroundColor: tokens.colorBrandBackground2,
});

const narrow = `@media (width < ${breakpointNarrow})`;
const tiny = `@media (width < ${breakpointTiny})`;

/** The title on its own line: the whole width, under Back and the actions, in a smaller size. */
const ownLine = {
  order: '1',
  flexBasis: '100%',
  fontSize: tokens.fontSizeBase500,
  lineHeight: tokens.lineHeightBase500,
};

const useStyles = makeStyles({
  mirrored: { flexDirection: 'row-reverse' },
  // A word too wide to sit beside the actions, as at large text sizes, moves them to the next line.
  wraps: { flexWrap: 'wrap' },
  // The content starts as a rounded sheet over the bottom of the band. Not in compact, where the height is precious.
  sheet: {
    position: 'relative',
    paddingBottom: `calc(${tokens.spacingVerticalS} + ${tokens.borderRadius4XLarge})`,
    '::after': {
      content: '""',
      position: 'absolute',
      insetInline: tokens.spacingHorizontalNone,
      bottom: tokens.spacingVerticalNone,
      height: tokens.borderRadius4XLarge,
      backgroundColor: tokens.colorNeutralBackground1,
      borderTopLeftRadius: tokens.borderRadius4XLarge,
      borderTopRightRadius: tokens.borderRadius4XLarge,
    },
  },
  plain: { backgroundColor: tokens.colorTransparentBackground },
  back: { flexShrink: '0', minWidth: tapTarget, minHeight: tapTarget },
  title: {
    // Focused by script when the screen appears, not a control: no focus ring.
    outlineStyle: 'none',
    flexGrow: '1',
    flexShrink: '1',
    flexBasis: '0',
    maxWidth: '100%',
    // Break between words: inside one only when it is wider than the whole bar.
    overflowWrap: 'break-word',
    margin: tokens.spacingVerticalNone,
    paddingInline: tokens.spacingHorizontalS,
  },
  titleMirrored: { textAlign: 'right' },
  titleLarge: { fontFamily: numberFont, fontWeight: tokens.fontWeightBold },
  // A long title on a narrow screen, and one long word on the smallest.
  titleLong: { [narrow]: ownLine },
  titleLongWord: { [tiny]: ownLine },
  titleCompact: { overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' },
  actions: {
    display: 'flex',
    marginInlineStart: 'auto',
    flexShrink: '0',
    columnGap: tokens.spacingHorizontalXS,
    '& > button, & > a': { minWidth: tapTarget, minHeight: tapTarget },
  },
  actionsMirrored: { flexDirection: 'row-reverse', marginInlineStart: '0', marginInlineEnd: 'auto' },
});

export interface TitleBarStyleProps {
  band: boolean;
  compact: boolean;
  mirrored: boolean;
  fit: TitleFit;
  className?: string | undefined;
}

export function useTitleBarStyles(props: TitleBarStyleProps) {
  const base = useRootBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(
      titleBarClassNames.root,
      base,
      !props.compact && props.band && classes.sheet,
      !props.compact && classes.wraps,
      !props.band && classes.plain,
      props.mirrored && classes.mirrored,
      props.className,
    ),
    back: mergeClasses(titleBarClassNames.back, classes.back),
    title: mergeClasses(
      titleBarClassNames.title,
      classes.title,
      props.mirrored && classes.titleMirrored,
      props.compact ? classes.titleCompact : classes.titleLarge,
      !props.compact && props.fit === 'long' && classes.titleLong,
      !props.compact && props.fit === 'longWord' && classes.titleLongWord,
    ),
    actions: mergeClasses(titleBarClassNames.actions, classes.actions, props.mirrored && classes.actionsMirrored),
  };
}
