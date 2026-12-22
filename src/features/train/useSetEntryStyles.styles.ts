import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { numberFont } from '../../ui/tokens';

export const setEntryClassNames = { root: 'tl-SetEntry' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  paddingTop: tokens.spacingVerticalM,
  borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
});

const useStyles = makeStyles({
  rest: { fontFamily: numberFont, color: tokens.colorNeutralForeground2 },
  error: { color: tokens.colorStatusDangerForeground1 },
});

export function useSetEntryStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(setEntryClassNames.root, root, props.className),
    rest: classes.rest,
    error: classes.error,
  };
}
