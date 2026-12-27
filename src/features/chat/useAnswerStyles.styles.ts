import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const answerClassNames = { root: 'tl-Answer' };

const useRootStyles = makeResetStyles({
  margin: tokens.spacingVerticalNone,
  width: '100%',
  overflowWrap: 'anywhere',
});

// Atomic, not part of the reset: Body1's own reset says `white-space: normal` and would win over another reset (#923).
const useStyles = makeStyles({ lines: { whiteSpace: 'pre-wrap' } });

export function useAnswerStyles(props: { className?: string | undefined }) {
  const root = useRootStyles();
  const classes = useStyles();
  return mergeClasses(answerClassNames.root, root, classes.lines, props.className);
}
