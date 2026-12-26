import { makeResetStyles, makeStaticStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { bottomBarSpace, contentMaxWidth, railWidth, tapTarget } from '../../ui';

export const shellClassNames = { root: 'tl-Shell', content: 'tl-Shell__content' };

/** Page resets every screen relies on: no default margin, and padding inside a box's width. */
export const useShellGlobalStyles = makeStaticStyles({
  '*': { boxSizing: 'border-box' },
  'html, body': { margin: '0' },
  body: { overflowX: 'clip' },
});

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  minHeight: '100dvh',
  color: tokens.colorNeutralForeground1,
  fontFamily: tokens.fontFamilyBase,
});

const useContentBaseClassName = makeResetStyles({
  flexGrow: '1',
  flexBasis: '0',
  minWidth: tokens.spacingHorizontalNone,
  // A long unbroken name or link wraps inside its box (and counts as breakable for flex and grid sizing) instead of
  // widening the page. It is inherited, so no screen repeats it (#823).
  overflowWrap: 'anywhere',
});

const useStyles = makeStyles({
  mirrored: { flexDirection: 'row-reverse' },
  // Under 600 px the bar is fixed along the bottom, so the content stops above it.
  withBar: { paddingBottom: bottomBarSpace },
  // The AI coach's button sits over the bottom of the screens: the last row scrolls clear of it (the button and a gap each side).
  lane: {
    paddingBottom: `calc(${tapTarget} + ${tokens.spacingVerticalXXL} + ${tokens.spacingVerticalXXL} + env(safe-area-inset-bottom))`,
  },
  // The rail is fixed, so the page makes room for it on its side; the column stays centred in what is left.
  railGap: { paddingInlineStart: railWidth },
  railGapMirrored: { paddingInlineEnd: railWidth },
  laneWithBar: {
    paddingBottom: `calc(${bottomBarSpace} + ${tapTarget} + ${tokens.spacingVerticalL} + ${tokens.spacingVerticalL})`,
  },
  // From 600 px one column, centred.
  column: { maxWidth: contentMaxWidth, marginInline: 'auto', width: '100%' },
  // From 1024 px the screens lay out their own panes.
  wide: { maxWidth: 'none' },
});

export function useShellStyles(props: {
  layout: 'bar' | 'rail' | 'sidebar';
  mirrored: boolean;
  coachButton: boolean;
  className?: string | undefined;
}) {
  const root = useRootBaseClassName();
  const content = useContentBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(
      shellClassNames.root,
      root,
      props.mirrored && classes.mirrored,
      props.layout === 'rail' && (props.mirrored ? classes.railGapMirrored : classes.railGap),
      props.className,
    ),
    content: mergeClasses(
      shellClassNames.content,
      content,
      props.layout === 'bar' && classes.withBar,
      props.coachButton && (props.layout === 'bar' ? classes.laneWithBar : classes.lane),
      props.layout === 'rail' && classes.column,
    ),
  };
}
