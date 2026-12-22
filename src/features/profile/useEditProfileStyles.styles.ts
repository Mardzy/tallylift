import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const editProfileClassNames = { root: 'tl-EditProfile' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useEditProfileStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(editProfileClassNames.root, root, props.className) };
}
