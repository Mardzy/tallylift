import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const chatHeaderClassNames = { root: 'tl-ChatHeader' };

const useRootStyles = makeResetStyles({
  display: 'flex',
  alignItems: 'center',
  gap: tokens.spacingHorizontalXS,
  paddingInline: tokens.spacingHorizontalL,
  paddingBlock: tokens.spacingVerticalS,
  borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
});

const useStyles = makeStyles({
  mirrored: { flexDirection: 'row-reverse' },
  title: { flex: 'auto', margin: tokens.spacingVerticalNone, minWidth: tokens.spacingHorizontalNone },
  titleMirrored: { textAlign: 'right' },
});

export function useChatHeaderStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const root = useRootStyles();
  const classes = useStyles();
  return {
    root: mergeClasses(chatHeaderClassNames.root, root, props.mirrored && classes.mirrored, props.className),
    title: mergeClasses(classes.title, props.mirrored && classes.titleMirrored),
  };
}
