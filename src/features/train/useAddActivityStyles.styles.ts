import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui/tokens';

export const addActivityClassNames = { root: 'tl-AddActivity' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

const useStyles = makeStyles({
  input: { minHeight: tapTarget },
  chips: { display: 'flex', flexWrap: 'wrap', gap: tokens.spacingHorizontalM },
  chip: { maxWidth: '100%', minHeight: tapTarget, whiteSpace: 'normal', overflowWrap: 'anywhere' },
});

export function useAddActivityStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(addActivityClassNames.root, root, props.className),
    input: classes.input,
    chips: classes.chips,
    chip: classes.chip,
  };
}
