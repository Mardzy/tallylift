import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const splitsPageClassNames = { hint: 'tl-SplitsPage__hint' };

const useHintBaseClassName = makeResetStyles({
  color: tokens.colorNeutralForeground2,
  paddingBlock: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useSplitsPageStyles(props: { className?: string | undefined }) {
  return { hint: mergeClasses(splitsPageClassNames.hint, useHintBaseClassName(), props.className) };
}
