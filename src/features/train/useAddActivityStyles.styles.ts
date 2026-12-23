import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const addActivityClassNames = { root: 'tl-AddActivity' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useAddActivityStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(addActivityClassNames.root, root, props.className) };
}
