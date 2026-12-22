import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const answerClassNames = { root: 'tl-Answer' };

const useRootStyles = makeResetStyles({
  margin: tokens.spacingVerticalNone,
  width: '100%',
  overflowWrap: 'anywhere',
  whiteSpace: 'pre-wrap',
});

export function useAnswerStyles(props: { className?: string | undefined }) {
  return mergeClasses(answerClassNames.root, useRootStyles(), props.className);
}
