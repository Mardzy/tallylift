import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui';

export const settingsClassNames = { root: 'tl-Settings' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalXL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

const useStyles = makeStyles({
  /** The label sits at the start and the switch at the end, as wide as the row, 48 px tall. */
  switch: { justifyContent: 'space-between', minHeight: tapTarget },
  /** A header, then its controls. */
  section: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalS },
  hint: { color: tokens.colorNeutralForeground2 },
  /** Action buttons: 12 px between them, 20 px above the first. */
  actions: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    rowGap: tokens.spacingVerticalM,
    paddingTop: tokens.spacingVerticalXL,
  },
});

export function useSettingsStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const root = useRootBaseClassName();
  const s = useStyles();
  return {
    root: mergeClasses(settingsClassNames.root, root, props.className),
    section: s.section,
    hint: s.hint,
    switch: s.switch,
    actions: s.actions,
  };
}
