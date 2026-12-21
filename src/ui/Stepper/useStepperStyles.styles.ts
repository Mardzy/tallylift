import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { buttonHeight, numberFont } from '../tokens';

export const stepperClassNames = { root: 'tl-Stepper' };

const useRowClassName = makeResetStyles({
  display: 'flex',
  alignItems: 'center',
  columnGap: tokens.spacingHorizontalM,
});

const useStyles = makeStyles({
  mirrored: { flexDirection: 'row-reverse' },
  field: { width: '100%' },
  value: { flex: 'auto', minWidth: tokens.spacingHorizontalNone, fontFamily: numberFont },
  spin: {
    width: '100%',
    minHeight: buttonHeight,
    // The typed value is the control; the minus and plus beside it are the 48 px buttons.
    '& .fui-SpinButton__incrementButton, & .fui-SpinButton__decrementButton': { display: 'none' },
  },
  input: { textAlign: 'center', fontFamily: numberFont, fontSize: 'inherit', fontWeight: 'inherit' },
});

export function useStepperStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const row = useRowClassName();
  const classes = useStyles();
  return {
    field: mergeClasses(stepperClassNames.root, classes.field, props.className),
    row: mergeClasses(row, props.mirrored && classes.mirrored),
    value: classes.value,
    spin: classes.spin,
    input: classes.input,
  };
}
