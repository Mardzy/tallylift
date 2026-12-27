import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const userMessageClassNames = { root: 'tl-UserMessage' };

const useRootStyles = makeResetStyles({
  alignSelf: 'flex-end',
  maxWidth: '85%',
  margin: tokens.spacingVerticalNone,
  padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
  backgroundColor: tokens.colorNeutralBackground1Hover,
  borderRadius: tokens.borderRadius2XLarge,
  overflowWrap: 'anywhere',
});

// `lines` is atomic, not part of the reset: Body1's own reset says `white-space: normal` and would win (#923).
const useStyles = makeStyles({ lines: { whiteSpace: 'pre-wrap' }, mirrored: { alignSelf: 'flex-start' } });

export function useUserMessageStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const root = useRootStyles();
  const classes = useStyles();
  return mergeClasses(
    userMessageClassNames.root,
    root,
    classes.lines,
    props.mirrored && classes.mirrored,
    props.className,
  );
}
