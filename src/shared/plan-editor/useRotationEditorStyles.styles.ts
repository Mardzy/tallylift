import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui/tokens';

export const rotationEditorClassNames = { root: 'tl-RotationEditor' };

const useRootClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
});

const useStyles = makeStyles({
  // A select is as wide as its longest option unless told it may shrink to its column (#823).
  input: { minHeight: tapTarget, minWidth: '0', maxWidth: '100%' },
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
