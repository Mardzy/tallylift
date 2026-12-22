import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const chatComposerClassNames = { root: 'tl-ChatComposer' };

const useRootStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  gap: tokens.spacingVerticalXS,
  paddingInline: tokens.spacingHorizontalL,
  paddingBlock: tokens.spacingVerticalS,
  borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
});

const useStyles = makeStyles({
  row: { display: 'flex', alignItems: 'flex-end', gap: tokens.spacingHorizontalS },
  mirrored: { flexDirection: 'row-reverse' },
  field: { flex: 'auto', minWidth: tokens.spacingHorizontalNone },
  hint: { color: tokens.colorNeutralForeground3 },
  hintMirrored: { textAlign: 'right' },
});

export function useChatComposerStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const root = useRootStyles();
  const classes = useStyles();
  return {
    root: mergeClasses(chatComposerClassNames.root, root, props.className),
    row: mergeClasses(classes.row, props.mirrored && classes.mirrored),
    field: classes.field,
    hint: mergeClasses(classes.hint, props.mirrored && classes.hintMirrored),
  };
}
