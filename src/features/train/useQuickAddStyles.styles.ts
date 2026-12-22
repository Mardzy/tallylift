import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const quickAddClassNames = { root: 'tl-QuickAdd' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useQuickAddStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(quickAddClassNames.root, root, props.className) };
}
