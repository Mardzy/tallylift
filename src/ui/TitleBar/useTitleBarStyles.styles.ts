import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { numberFont, tapTarget } from '../tokens';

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

const useStyles = makeStyles({
  mirrored: { flexDirection: 'row-reverse' },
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
    margin: tokens.spacingVerticalNone,
    paddingInline: tokens.spacingHorizontalS,
  },
  titleMirrored: { textAlign: 'right' },
  titleLarge: { fontFamily: numberFont, fontWeight: tokens.fontWeightBold },
  titleCompact: { overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' },
  actions: {
    display: 'flex',
    flexShrink: '0',
    columnGap: tokens.spacingHorizontalXS,
    '& > button, & > a': { minWidth: tapTarget, minHeight: tapTarget },
  },
  actionsMirrored: { flexDirection: 'row-reverse' },
});

export interface TitleBarStyleProps {
  band: boolean;
  compact: boolean;
  mirrored: boolean;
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
    ),
    actions: mergeClasses(titleBarClassNames.actions, classes.actions, props.mirrored && classes.actionsMirrored),
  };
}
