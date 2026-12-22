import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { composerRadius, tapTarget } from '../../ui/tokens';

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
    borderRadius: composerRadius,
    backgroundColor: tokens.colorNeutralBackground1,
    // The ring shows for the field only, not for Send or the plus. The foreground colour is at least 3:1 on the page.
    ':has(textarea:focus-visible)': {
      outlineStyle: 'solid',
      outlineWidth: tokens.strokeWidthThick,
      outlineColor: tokens.colorNeutralForeground1,
    },
  },
  mirrored: { flexDirection: 'row-reverse' },
  round: { borderRadius: tokens.borderRadiusCircular },
  // The pill draws the border and the focus ring, so Fluent's own are switched off. The field is as tall as a button
  // and centres its text with it; more rows grow it from there.
  field: {
    flex: 'auto',
    minWidth: tokens.spacingHorizontalNone,
    minHeight: tapTarget,
    alignSelf: 'center',
    // Fluent reserves 2 px under the field for its accent line, which is switched off here.
    paddingBottom: tokens.spacingVerticalNone,
    display: 'flex',
    alignItems: 'center',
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
  // Fluent's textarea has its own 52 px minimum height; it is cleared so one row is exactly a button tall: the line
  // plus equal padding above and below fills tapTarget.
  text: {
    display: 'block',
    minHeight: tokens.spacingVerticalNone,
    paddingBlock: `calc((${tapTarget} - ${tokens.lineHeightBase300}) / 2)`,
    paddingInline: tokens.spacingHorizontalXS,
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
    text: classes.text,
    hint: mergeClasses(classes.hint, props.mirrored && classes.hintMirrored),
  };
}
