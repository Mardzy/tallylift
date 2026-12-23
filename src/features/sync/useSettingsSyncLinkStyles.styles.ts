import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui';

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalS,
});

const useStyles = makeStyles({
  /** The label at the start, the switch at the end, as wide as the row, 48 px tall. */
  switch: { justifyContent: 'space-between', minHeight: tapTarget },
  hint: { color: tokens.colorNeutralForeground2 },
});

export function useSettingsSyncLinkStyles(props: { className?: string | undefined } = {}) {
  const root = useRootBaseClassName();
  const s = useStyles();
  return { root: mergeClasses(root, props.className), switch: s.switch, hint: s.hint };
}
