import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const dayViewClassNames = { root: 'tl-DayView' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  paddingBottom: tokens.spacingVerticalXXL,
});

export function useDayViewStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(dayViewClassNames.root, root, props.className) };
}
