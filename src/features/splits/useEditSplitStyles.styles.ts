import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const editSplitClassNames = { root: 'tl-EditSplit', row: 'tl-EditSplit__row' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

const useRowBaseClassName = makeResetStyles({
  display: 'flex',
  alignItems: 'center',
  columnGap: tokens.spacingHorizontalS,
});

const useStyles = makeStyles({ mirrored: { flexDirection: 'row-reverse' } });

export function useEditSplitStyles(props: { className?: string | undefined; mirrored?: boolean }) {
  const s = useStyles();
  const root = useRootBaseClassName();
  const row = useRowBaseClassName();
  return {
    root: mergeClasses(editSplitClassNames.root, root, props.className),
    row: mergeClasses(editSplitClassNames.row, row, props.mirrored && s.mirrored),
  };
}
