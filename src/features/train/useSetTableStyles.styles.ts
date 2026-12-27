import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { numberFont } from '../../ui/tokens';

export const setTableClassNames = { root: 'tl-SetTable' };

const useRootBaseClassName = makeResetStyles({
  width: '100%',
  borderCollapse: 'collapse',
  textAlign: 'start',
});

const useStyles = makeStyles({
  head: { color: tokens.colorNeutralForeground3, fontWeight: tokens.fontWeightSemibold, textAlign: 'start' },
  cell: {
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalS,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    verticalAlign: 'middle',
  },
  current: { backgroundColor: tokens.colorNeutralBackground1Hover },
  number: { fontFamily: numberFont },
  muted: { color: tokens.colorNeutralForeground3 },
  note: { display: 'block', color: tokens.colorNeutralForeground3 },
  // What the person wrote: it wraps, even a long word, and stays in the body font.
  written: { display: 'block', fontFamily: tokens.fontFamilyBase, overflowWrap: 'anywhere' },
  logged: {
    flexWrap: 'wrap',
    whiteSpace: 'normal',
    textAlign: 'start',
    columnGap: tokens.spacingHorizontalS,
    paddingInline: tokens.spacingHorizontalNone,
    color: tokens.colorStatusSuccessForeground1,
    fontFamily: numberFont,
  },
  // A value never breaks mid-way at the largest system font: the hint wraps below it as a unit.
  value: { whiteSpace: 'nowrap' },
  edit: { color: tokens.colorNeutralForeground3, fontFamily: 'inherit' },
});

export function useSetTableStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const classes = useStyles();
  return { ...classes, root: mergeClasses(setTableClassNames.root, root, props.className) };
}
