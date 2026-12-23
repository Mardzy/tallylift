import { makeResetStyles, mergeClasses } from '@fluentui/react-components';

export const answerLinkClassNames = { root: 'tl-AnswerLink' };

/** A long label wraps inside the button instead of overflowing the sheet. */
const useRootStyles = makeResetStyles({
  maxWidth: '100%',
  whiteSpace: 'normal',
  textAlign: 'start',
  overflowWrap: 'anywhere',
});

export function useAnswerLinkStyles(props: { className?: string | undefined }) {
  return mergeClasses(answerLinkClassNames.root, useRootStyles(), props.className);
}
