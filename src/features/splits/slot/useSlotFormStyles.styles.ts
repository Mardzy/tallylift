import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../../ui/tokens';

export const slotFormClassNames = { root: 'tl-SlotForm' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
  // Inputs and the dropdown are tap targets too: 48 px tall like the buttons.
  '& .fui-Input, & .fui-Dropdown__button': { minHeight: tapTarget },
});

export function useSlotFormStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(slotFormClassNames.root, root, props.className) };
}
