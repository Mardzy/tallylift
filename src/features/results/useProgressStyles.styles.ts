import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { contentMaxWidth } from '../../ui/tokens';

export const progressClassNames = { root: 'tl-Progress', footnote: 'tl-Progress__footnote' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  maxWidth: contentMaxWidth,
});

const useStyles = makeStyles({ footnote: { color: tokens.colorNeutralForeground3 } });

export function useProgressStyles() {
  const root = useRootBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(progressClassNames.root, root),
    footnote: mergeClasses(progressClassNames.footnote, classes.footnote),
  };
}
