import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const formFieldClassNames = { root: 'tl-FormField', unit: 'tl-FormField__unit' };

const useRootClassName = makeResetStyles({ width: '100%' });
const useUnitClassName = makeResetStyles({
  color: tokens.colorNeutralForeground3,
  paddingInlineEnd: tokens.spacingHorizontalS,
});

export function useFormFieldStyles(className?: string) {
  const root = useRootClassName();
  const unit = useUnitClassName();
  return {
    root: mergeClasses(formFieldClassNames.root, root, className),
    unit: mergeClasses(formFieldClassNames.unit, unit),
  };
}
