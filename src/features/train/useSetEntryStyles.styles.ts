import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { bottomBarSpace, numberFont } from '../../ui/tokens';

export const setEntryClassNames = { root: 'tl-SetEntry' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  paddingTop: tokens.spacingVerticalM,
  borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  // Scrolled into view after a set is logged (useRevealOpened): stop above the bottom bar, not under it (#789).
  scrollMarginBottom: `calc(${bottomBarSpace} + ${tokens.spacingVerticalL})`,
});

const useStyles = makeStyles({
  heading: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: tokens.spacingHorizontalM,
  },
  rest: { fontFamily: numberFont, color: tokens.colorNeutralForeground2 },
  error: { color: tokens.colorStatusDangerForeground1 },
});

export function useSetEntryStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(setEntryClassNames.root, root, props.className),
    heading: classes.heading,
    rest: classes.rest,
    error: classes.error,
  };
}
