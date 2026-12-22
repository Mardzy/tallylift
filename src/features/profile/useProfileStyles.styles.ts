import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const profileClassNames = { root: 'tl-Profile', entries: 'tl-Profile__entries' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

const useStyles = makeStyles({
  /** The end of an entry row: the value, then Edit and Delete. */
  trailing: { display: 'flex', alignItems: 'center', columnGap: tokens.spacingHorizontalXS },
  trailingMirrored: { flexDirection: 'row-reverse' },
  value: { color: tokens.colorNeutralForeground2 },
  /** A section heading with its Add button at the other end. */
  heading: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: tokens.spacingHorizontalM,
  },
  headingMirrored: { flexDirection: 'row-reverse' },
});

export function useProfileStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const root = useRootBaseClassName();
  const s = useStyles();
  return {
    root: mergeClasses(profileClassNames.root, root, props.className),
    trailing: mergeClasses(s.trailing, props.mirrored && s.trailingMirrored),
    value: s.value,
    heading: mergeClasses(s.heading, props.mirrored && s.headingMirrored),
  };
}
