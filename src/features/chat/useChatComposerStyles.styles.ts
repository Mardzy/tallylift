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
  pill: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: tokens.spacingHorizontalXS,
    padding: tokens.spacingHorizontalXS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: tokens.colorNeutralBackground1,
    ':focus-within': {
      borderTopColor: tokens.colorNeutralStroke1Pressed,
      borderRightColor: tokens.colorNeutralStroke1Pressed,
      borderBottomColor: tokens.colorNeutralStroke1Pressed,
      borderLeftColor: tokens.colorNeutralStroke1Pressed,
    },
  },
  mirrored: { flexDirection: 'row-reverse' },
  round: { borderRadius: tokens.borderRadiusCircular },
  // The pill draws the border and the focus ring, so Fluent's own are switched off.
  field: {
    flex: 'auto',
    minWidth: tokens.spacingHorizontalNone,
    alignSelf: 'center',
    border: 'none',
    backgroundColor: 'transparent',
    '::after': { display: 'none' },
    ':focus-within': {
      borderTopStyle: 'none',
      borderRightStyle: 'none',
      borderBottomStyle: 'none',
      borderLeftStyle: 'none',
    },
    ':focus-within::after': { display: 'none' },
  },
  hint: { color: tokens.colorNeutralForeground3 },
  hintMirrored: { textAlign: 'right' },
});

export function useChatComposerStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const root = useRootStyles();
  const classes = useStyles();
  return {
    root: mergeClasses(chatComposerClassNames.root, root, props.className),
    pill: mergeClasses(classes.pill, props.mirrored && classes.mirrored),
    round: classes.round,
    field: classes.field,
    hint: mergeClasses(classes.hint, props.mirrored && classes.hintMirrored),
  };
}
