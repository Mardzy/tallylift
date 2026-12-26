import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { composerRadius, tapTarget } from '../../ui/tokens';

export const chatComposerClassNames = { root: 'tl-ChatComposer' };

const useRootStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  paddingInline: tokens.spacingHorizontalL,
  paddingBlock: tokens.spacingVerticalS,
});

const useStyles = makeStyles({
  // One rounded box holds the field and the buttons. Its corner is concentric with the round buttons in it.
  box: {
    display: 'flex',
    flexDirection: 'column',
    padding: tokens.spacingHorizontalXS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    borderRadius: composerRadius,
    backgroundColor: tokens.colorNeutralBackground1,
    // The box shows the focus of the field by darkening its one border, to at least 3:1 on the page.
    ':has(textarea:focus-visible)': {
      borderTopColor: tokens.colorNeutralForeground3,
      borderRightColor: tokens.colorNeutralForeground3,
      borderBottomColor: tokens.colorNeutralForeground3,
      borderLeftColor: tokens.colorNeutralForeground3,
    },
    // Forced colours repaint every border alike, so there the focus needs an outline.
    '@media (forced-colors: active)': {
      ':has(textarea:focus-visible)': {
        outlineStyle: 'solid',
        outlineWidth: tokens.strokeWidthThick,
      },
    },
  },
  row: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalXS },
  rowMirrored: { flexDirection: 'row-reverse' },
  model: { flex: 'auto', display: 'flex', minWidth: tokens.spacingHorizontalNone },
  modelMirrored: { justifyContent: 'flex-end' },
  round: { borderRadius: tokens.borderRadiusCircular },
  // The box draws the only border, so all of Fluent's are switched off, in every state.
  field: {
    minWidth: tokens.spacingHorizontalNone,
    minHeight: tapTarget,
    // Fluent reserves 2 px under the field for its accent line, which is switched off here.
    paddingBottom: tokens.spacingVerticalNone,
    display: 'flex',
    alignItems: 'center',
    borderTopStyle: 'none',
    borderRightStyle: 'none',
    borderBottomStyle: 'none',
    borderLeftStyle: 'none',
    backgroundColor: 'transparent',
    '::after': { display: 'none' },
    ':focus-within': {
      borderTopStyle: 'none',
      borderRightStyle: 'none',
      borderBottomStyle: 'none',
      borderLeftStyle: 'none',
      outlineStyle: 'none',
    },
    ':focus-within::after': { display: 'none' },
  },
  // Fluent's textarea has its own 52 px minimum height; it is cleared so one row is exactly a button tall: the line
  // plus equal padding above and below fills tapTarget.
  text: {
    display: 'block',
    minHeight: tokens.spacingVerticalNone,
    paddingBlock: `calc((${tapTarget} - ${tokens.lineHeightBase300}) / 2)`,
    paddingInline: tokens.spacingHorizontalM,
  },
  // Empty, it takes no room: it stays mounted so that what dictation says is announced.
  status: { color: tokens.colorNeutralForeground3, paddingInline: tokens.spacingHorizontalM },
  statusMirrored: { textAlign: 'right' },
});

export function useChatComposerStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const root = useRootStyles();
  const classes = useStyles();
  return {
    root: mergeClasses(chatComposerClassNames.root, root, props.className),
    box: classes.box,
    row: mergeClasses(classes.row, props.mirrored && classes.rowMirrored),
    model: mergeClasses(classes.model, props.mirrored && classes.modelMirrored),
    round: classes.round,
    field: classes.field,
    text: classes.text,
    status: mergeClasses(classes.status, props.mirrored && classes.statusMirrored),
  };
}
