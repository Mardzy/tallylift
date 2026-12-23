import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const slotFormClassNames = { root: 'tl-SlotForm' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useSlotFormStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(slotFormClassNames.root, root, props.className) };
}
