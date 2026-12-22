import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const weightFormClassNames = { root: 'tl-WeightForm' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useWeightFormStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(weightFormClassNames.root, root, props.className) };
}
