import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const transcriptClassNames = { root: 'tl-Transcript' };

const useRootStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  gap: tokens.spacingVerticalL,
  boxSizing: 'border-box',
  height: '100%',
  overflowY: 'auto',
  padding: tokens.spacingHorizontalL,
});

export function useTranscriptStyles(props: { className?: string | undefined }) {
  const root = useRootStyles();
  return { root: mergeClasses(transcriptClassNames.root, root, props.className) };
}
