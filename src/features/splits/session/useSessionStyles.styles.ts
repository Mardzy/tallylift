import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const sessionClassNames = { root: 'tl-Session', buttons: 'tl-Session__buttons', note: 'tl-Session__note' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

const useStyles = makeStyles({
  buttons: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' },
  mirrored: { flexDirection: 'row-reverse' },
  note: { whiteSpace: 'pre-wrap', color: tokens.colorNeutralForeground2 },
});

export function useSessionStyles(props: { mirrored?: boolean; className?: string | undefined }) {
  const root = useRootBaseClassName();
  const s = useStyles();
  return {
    root: mergeClasses(sessionClassNames.root, root, props.className),
    buttons: mergeClasses(sessionClassNames.buttons, s.buttons, props.mirrored && s.mirrored),
    note: mergeClasses(sessionClassNames.note, s.note),
  };
}
