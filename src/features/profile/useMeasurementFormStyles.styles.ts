import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const measurementFormClassNames = { root: 'tl-MeasurementForm' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useMeasurementFormStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(measurementFormClassNames.root, root, props.className) };
}
