import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { contentMaxWidth } from '../../ui/tokens';

export const exerciseFormClassNames = { root: 'tl-ExerciseForm' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  maxWidth: contentMaxWidth,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useExerciseFormStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(exerciseFormClassNames.root, root, props.className) };
}
