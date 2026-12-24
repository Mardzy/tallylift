import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui/tokens';

export const dayActivitiesClassNames = { root: 'tl-DayActivities' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalS,
  paddingInline: tokens.spacingHorizontalM,
});

const useStyles = makeStyles({
  list: {
    listStyleType: 'none',
    margin: tokens.spacingVerticalNone,
    padding: tokens.spacingVerticalNone,
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalS,
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    columnGap: tokens.spacingHorizontalS,
    minHeight: tapTarget,
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  text: {
    flex: 'auto',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalXXS,
  },
  top: { display: 'flex', justifyContent: 'space-between', columnGap: tokens.spacingHorizontalS },
  name: { overflowWrap: 'anywhere' },
  figures: { color: tokens.colorNeutralForeground3, whiteSpace: 'nowrap' },
  note: { color: tokens.colorNeutralForeground3, overflowWrap: 'anywhere' },
});

export function useDayActivitiesStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(dayActivitiesClassNames.root, root, props.className),
    list: classes.list,
    row: classes.row,
    text: classes.text,
    top: classes.top,
    name: classes.name,
    figures: classes.figures,
    note: classes.note,
  };
}
