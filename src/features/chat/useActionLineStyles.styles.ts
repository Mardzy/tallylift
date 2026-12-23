import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const actionLineClassNames = {
  root: 'tl-ActionLine',
  icon: 'tl-ActionLine__icon',
  body: 'tl-ActionLine__body',
  note: 'tl-ActionLine__note',
  buttons: 'tl-ActionLine__buttons',
};

const useRootStyles = makeResetStyles({
  display: 'flex',
  alignItems: 'center',
  gap: tokens.spacingHorizontalM,
  boxSizing: 'border-box',
  width: '100%',
  paddingBlock: tokens.spacingVerticalXS,
  paddingInlineStart: tokens.spacingHorizontalM,
  paddingInlineEnd: tokens.spacingHorizontalXS,
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  borderRadius: tokens.borderRadius2XLarge,
});

const useIconStyles = makeResetStyles({
  flex: 'none',
  color: tokens.colorStatusSuccessForeground1,
  fontSize: tokens.fontSizeBase400,
});

const useBodyStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  flex: 'auto',
  minWidth: tokens.spacingHorizontalNone,
  overflowWrap: 'anywhere',
});

const useNoteStyles = makeResetStyles({ color: tokens.colorStatusWarningForeground1 });

const useStyles = makeStyles({
  undone: { color: tokens.colorNeutralForeground3 },
  stacked: { flexWrap: 'wrap' },
  stackedBody: { flexBasis: '70%' },
  label: { flex: 'none', paddingInlineEnd: tokens.spacingHorizontalM, color: tokens.colorNeutralForeground3 },
});

const useButtonsStyles = makeResetStyles({ display: 'flex', flex: 'none', marginInlineStart: 'auto' });

export function useActionLineStyles(props: { undone: boolean; stacked?: boolean; className?: string | undefined }) {
  const root = useRootStyles();
  const icon = useIconStyles();
  const body = useBodyStyles();
  const note = useNoteStyles();
  const variants = useStyles();
  const buttons = useButtonsStyles();
  return {
    root: mergeClasses(
      actionLineClassNames.root,
      root,
      props.undone && variants.undone,
      props.stacked && variants.stacked,
      props.className,
    ),
    icon: mergeClasses(actionLineClassNames.icon, icon, props.undone && variants.undone),
    body: mergeClasses(actionLineClassNames.body, body, props.stacked && variants.stackedBody),
    buttons: mergeClasses(actionLineClassNames.buttons, buttons),
    note: mergeClasses(actionLineClassNames.note, note),
    label: variants.label,
  };
}
