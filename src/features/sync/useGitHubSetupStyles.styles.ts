import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const gitHubSetupClassNames = { root: 'tl-GitHubSetup' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

export function useGitHubSetupStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  return { root: mergeClasses(gitHubSetupClassNames.root, root, props.className) };
}
