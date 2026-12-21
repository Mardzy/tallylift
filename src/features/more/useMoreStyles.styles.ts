import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const moreClassNames = { root: 'tl-More', group: 'tl-More__group' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useMoreStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(moreClassNames.root, root, props.className) };
}
