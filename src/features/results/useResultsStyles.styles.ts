import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { contentMaxWidth } from '../../ui/tokens';

export const resultsClassNames = {
  root: 'tl-Results',
  list: 'tl-Results__list',
  hint: 'tl-Results__hint',
};

const useRootBaseClassName = makeResetStyles({
  paddingInline: tokens.spacingHorizontalM,
  paddingBottom: tokens.spacingVerticalL,
});

const useListBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  maxWidth: contentMaxWidth,
});

const useStyles = makeStyles({
  hint: { color: tokens.colorNeutralForeground2, paddingBlock: tokens.spacingVerticalL },
});

export function useResultsStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const list = useListBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(resultsClassNames.root, root, props.className),
    list: mergeClasses(resultsClassNames.list, list),
    hint: mergeClasses(resultsClassNames.hint, classes.hint),
  };
}
