import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui/tokens';

export const rotationEditorClassNames = { root: 'tl-RotationEditor' };

const useRootClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
});

const useStyles = makeStyles({
  input: { minHeight: tapTarget },
  buttons: { display: 'flex', columnGap: tokens.spacingHorizontalM },
});

export function useRotationEditorStyles({ className }: { className?: string | undefined } = {}) {
  const root = useRootClassName();
  const s = useStyles();
  return {
    root: mergeClasses(rotationEditorClassNames.root, root, className),
    input: s.input,
    buttons: s.buttons,
  };
}
