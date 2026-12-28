import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { bottomBarSpace, phoneLandscape } from '../../ui/tokens';

export const exerciseClassNames = { root: 'tl-Exercise' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  padding: tokens.spacingHorizontalL,
  listStyleType: 'none',
  backgroundColor: tokens.colorNeutralCardBackground,
  borderRadius: tokens.borderRadius2XLarge,
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
});

const landscape = `@media ${phoneLandscape}`;

const useStyles = makeStyles({
  /** The set table and the entry: stacked, or side by side in phone landscape where the screen is too short. */
  body: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalM,
    [landscape]: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      columnGap: tokens.spacingHorizontalL,
      alignItems: 'start',
    },
  },
  entry: { [landscape]: { paddingTop: tokens.spacingVerticalNone, borderTopStyle: 'none' } },
  /** An action row that continues the group above it: 12 px from it, not the 20 px that opens a new group. */
  tight: { paddingTop: tokens.spacingVerticalNone },
  /** "Superset with next" and "Remove from superset", under the exercise's actions. */
  superset: { display: 'flex', flexDirection: 'column' },
  collapsed: { padding: tokens.spacingHorizontalNone },
  current: {
    // Scrolled into view when opened (useRevealOpened): stop above the tab bar, not under it.
    scrollMarginBottom: `calc(${bottomBarSpace} + ${tokens.spacingVerticalL})`,
    borderTopColor: tokens.colorBrandStroke1,
    borderRightColor: tokens.colorBrandStroke1,
    borderBottomColor: tokens.colorBrandStroke1,
    borderLeftColor: tokens.colorBrandStroke1,
  },
  head: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: tokens.spacingHorizontalM },
  name: { flex: 'auto', margin: tokens.spacingHorizontalNone },
  rowButton: {
    width: '100%',
    justifyContent: 'flex-start',
    columnGap: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadius2XLarge,
    textAlign: 'start',
  },
  rowName: { flex: 'auto' },
  notes: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', rowGap: tokens.spacingVerticalXS },
  written: { overflowWrap: 'anywhere' },
  muted: { color: tokens.colorNeutralForeground3 },
  success: { color: tokens.colorStatusSuccessForeground1 },
  circle: {
    flex: 'none',
    width: tokens.spacingHorizontalL,
    height: tokens.spacingHorizontalL,
    borderRadius: tokens.borderRadiusCircular,
    border: `${tokens.strokeWidthThick} solid ${tokens.colorNeutralStroke1}`,
  },
});

export function useExerciseStyles(props: { collapsed?: boolean; current?: boolean; className?: string | undefined }) {
  const root = useRootBaseClassName();
  const classes = useStyles();
  return {
    ...classes,
    root: mergeClasses(
      exerciseClassNames.root,
      root,
      props.collapsed && classes.collapsed,
      props.current && classes.current,
      props.className,
    ),
  };
}
