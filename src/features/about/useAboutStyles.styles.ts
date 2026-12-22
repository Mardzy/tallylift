import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const aboutClassNames = { root: 'tl-About' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useAboutStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(aboutClassNames.root, root, props.className) };
}
