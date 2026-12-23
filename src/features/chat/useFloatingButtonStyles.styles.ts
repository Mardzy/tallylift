import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { bottomBarHeight, floatingButtonLayer } from '../../ui';

export const floatingButtonClassNames = { root: 'tl-FloatingButton' };

const useBaseClassName = makeResetStyles({
  position: 'fixed',
  zIndex: floatingButtonLayer,
  bottom: `calc(${tokens.spacingVerticalXXL} + env(safe-area-inset-bottom))`,
  backgroundColor: tokens.colorNeutralBackground1,
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  boxShadow: tokens.shadow8,
  color: tokens.colorNeutralForeground1,
  borderRadius: tokens.borderRadiusCircular,
  transitionProperty: 'opacity',
  transitionDuration: tokens.durationFast,
  transitionTimingFunction: tokens.curveEasyEase,
  '& svg': { color: tokens.colorPalettePurpleForeground2 },
  '@media (prefers-reduced-motion: reduce)': { transitionProperty: 'none' },
});

const useStyles = makeStyles({
  // From 600 px: the content's bottom corner, 24 px in. Left-handed mirrors it.
  right: { right: tokens.spacingHorizontalXXL },
  left: { left: tokens.spacingHorizontalXXL },
  // Under 600 px: above the bottom bar, 16 px from the edge.
  bar: { bottom: `calc(${bottomBarHeight} + env(safe-area-inset-bottom) + ${tokens.spacingVerticalL})` },
  barRight: { right: tokens.spacingHorizontalL },
  barLeft: { left: tokens.spacingHorizontalL },
  // While yielded the button is also out of the tab order and not announced (see FloatingButton), and cannot be tapped.
  yielded: { opacity: '0', pointerEvents: 'none' },
});

export function useFloatingButtonStyles(props: { bar: boolean; mirrored: boolean; yielded: boolean }) {
  const base = useBaseClassName();
  const classes = useStyles();
  return mergeClasses(
    floatingButtonClassNames.root,
    base,
    props.bar && classes.bar,
    props.mirrored ? (props.bar ? classes.barLeft : classes.left) : props.bar ? classes.barRight : classes.right,
    props.yielded && classes.yielded,
  );
}
