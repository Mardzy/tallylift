import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { bottomBarHeight, railWidth, sidebarWidth } from '../../ui';

export const navClassNames = {
  bar: 'tl-NavBar',
  rail: 'tl-NavRail',
  sidebar: 'tl-NavSidebar',
  list: 'tl-Nav__list',
  groupLabel: 'tl-Nav__groupLabel',
};

/** Above the legacy screens' sheets (which sit at 55), so the bar stays tappable. */
const navLayer = 60;

const useBarBaseClassName = makeResetStyles({
  position: 'fixed',
  left: '0',
  right: '0',
  bottom: '0',
  zIndex: navLayer,
  display: 'flex',
  minHeight: bottomBarHeight,
  paddingBottom: 'env(safe-area-inset-bottom)',
  backgroundColor: tokens.colorNeutralBackground1,
  borderTopWidth: tokens.strokeWidthThin,
  borderTopStyle: 'solid',
  borderTopColor: tokens.colorNeutralStroke2,
});

const useSideBaseClassName = makeResetStyles({
  position: 'sticky',
  top: '0',
  alignSelf: 'flex-start',
  flexShrink: '0',
  boxSizing: 'border-box',
  height: '100dvh',
  overflowY: 'auto',
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalXS,
  paddingTop: tokens.spacingVerticalS,
  paddingBottom: tokens.spacingVerticalS,
  paddingInline: tokens.spacingHorizontalS,
  backgroundColor: tokens.colorNeutralBackground1,
  borderInlineEndWidth: tokens.strokeWidthThin,
  borderInlineEndStyle: 'solid',
  borderInlineEndColor: tokens.colorNeutralStroke2,
});

const useListBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalXS,
  margin: tokens.spacingVerticalNone,
  padding: tokens.spacingHorizontalNone,
  listStyleType: 'none',
});

const useStyles = makeStyles({
  groupLabel: {
    display: 'block',
    paddingTop: tokens.spacingVerticalM,
    paddingBottom: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalM,
    color: tokens.colorNeutralForeground2,
  },
  barMirrored: { flexDirection: 'row-reverse' },
  // The rail stays put while the content scrolls, and clears the status bar and a display cutout (landscape phones).
  rail: {
    position: 'fixed',
    top: '0',
    // The body is padded by the safe-area insets, so the fixed rail starts inside the side inset as the in-flow one did.
    insetInlineStart: 'env(safe-area-inset-left)',
    // No z-index (as the sticky rail had none): sheets and dialogs, which sit above the screens, cover it too.
    width: railWidth,
    paddingTop: `calc(${tokens.spacingVerticalS} + env(safe-area-inset-top))`,
    paddingBottom: `calc(${tokens.spacingVerticalS} + env(safe-area-inset-bottom))`,
  },
  railMirrored: { insetInlineStart: 'auto', insetInlineEnd: 'env(safe-area-inset-right)' },
  sidebar: { width: sidebarWidth },
  // The nav is on the right in left-handed mode, so its edge faces the other way.
  sideMirrored: {
    borderInlineEndColor: 'transparent',
    borderInlineStartWidth: tokens.strokeWidthThin,
    borderInlineStartStyle: 'solid',
    borderInlineStartColor: tokens.colorNeutralStroke2,
  },
});

export function useNavStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const bar = useBarBaseClassName();
  const side = useSideBaseClassName();
  const list = useListBaseClassName();
  const classes = useStyles();
  return {
    bar: mergeClasses(navClassNames.bar, bar, props.mirrored && classes.barMirrored, props.className),
    rail: mergeClasses(
      navClassNames.rail,
      side,
      classes.rail,
      props.mirrored && classes.sideMirrored,
      props.mirrored && classes.railMirrored,
      props.className,
    ),
    sidebar: mergeClasses(
      navClassNames.sidebar,
      side,
      classes.sidebar,
      props.mirrored && classes.sideMirrored,
      props.className,
    ),
    list: mergeClasses(navClassNames.list, list),
    groupLabel: mergeClasses(navClassNames.groupLabel, classes.groupLabel),
  };
}
