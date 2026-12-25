import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const gitHubSetupClassNames = { root: 'tl-GitHubSetup' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

const useStyles = makeStyles({
  // A long file path in an error has no break points: wrap it instead of overflowing the box.
  error: { overflowWrap: 'anywhere' },
});

export function useGitHubSetupStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const styles = useStyles();
  return { root: mergeClasses(gitHubSetupClassNames.root, root, props.className), error: styles.error };
}
