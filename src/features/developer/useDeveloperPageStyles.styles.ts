import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

const useBodyBaseClassName = makeResetStyles({
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useDeveloperPageStyles(props: { className?: string | undefined }) {
  const body = useBodyBaseClassName();
  return { body: mergeClasses(body, props.className) };
}
