import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const dateFieldClassNames = { root: 'tl-DateField' };

const useStyles = makeStyles({
  root: { display: 'flex', alignItems: 'flex-start', columnGap: tokens.spacingHorizontalM },
  field: { flexGrow: '1', minWidth: tokens.spacingHorizontalNone },
  // The label sits above the box: the button starts level with the box, not the label.
  pick: {
    marginTop: `calc(${tokens.lineHeightBase300} + ${tokens.spacingVerticalXXS} + ${tokens.spacingVerticalXXS})`,
    flexShrink: '0',
  },
  // The device's own date picker, opened by the button and never seen or focused.
  native: {
    position: 'absolute',
    insetInlineEnd: tokens.spacingHorizontalNone,
    bottom: tokens.spacingVerticalNone,
    width: tokens.strokeWidthThin,
    overflowX: 'hidden',
    overflowY: 'hidden',
    opacity: '0',
    pointerEvents: 'none',
  },
  anchor: { position: 'relative' },
});

export function useDateFieldStyles(props: { className?: string | undefined }) {
  const s = useStyles();
  return {
    root: mergeClasses(dateFieldClassNames.root, s.root, s.anchor, props.className),
    field: s.field,
    pick: s.pick,
    native: s.native,
  };
}
