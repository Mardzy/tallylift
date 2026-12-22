import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { numberFont } from '../../ui/tokens';

export const entryFieldClassNames = { root: 'tl-EntryField' };

const useRowClassName = makeResetStyles({
  display: 'flex',
  alignItems: 'center',
  columnGap: tokens.spacingHorizontalM,
});

const useStyles = makeStyles({
  mirrored: { flexDirection: 'row-reverse' },
  value: { flex: 'auto', minWidth: tokens.spacingHorizontalNone, fontFamily: numberFont },
  input: { width: '100%', textAlign: 'center', fontFamily: numberFont, fontSize: 'inherit', fontWeight: 'inherit' },
});

export function useEntryFieldStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const row = useRowClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(entryFieldClassNames.root, props.className),
    row: mergeClasses(row, props.mirrored && classes.mirrored),
    value: classes.value,
    input: classes.input,
  };
}
