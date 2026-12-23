import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { contentMaxWidth } from '../../ui/tokens';

export const resultsClassNames = {
  root: 'tl-Results',
  list: 'tl-Results__list',
  hint: 'tl-Results__hint',
  more: 'tl-Results__more',
  status: 'tl-Results__status',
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

const useMoreBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  rowGap: tokens.spacingVerticalXS,
  color: tokens.colorNeutralForeground2,
});

const useStatusBaseClassName = makeResetStyles({ '&:focus-visible': { outlineStyle: 'none' } });

const useStyles = makeStyles({
  hint: { color: tokens.colorNeutralForeground2, paddingBlock: tokens.spacingVerticalL },
});

export function useResultsStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const list = useListBaseClassName();
  const status = useStatusBaseClassName();
  const more = useMoreBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(resultsClassNames.root, root, props.className),
    list: mergeClasses(resultsClassNames.list, list),
    status: mergeClasses(resultsClassNames.status, status),
    more: mergeClasses(resultsClassNames.more, more),
    hint: mergeClasses(resultsClassNames.hint, classes.hint),
  };
}
