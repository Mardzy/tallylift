import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const backBarClassNames = { root: 'tl-BackBar' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  paddingTop: tokens.spacingVerticalXS,
  paddingBottom: tokens.spacingVerticalXS,
  paddingInline: tokens.spacingHorizontalS,
  backgroundColor: tokens.colorNeutralBackground1,
  borderBottomWidth: tokens.strokeWidthThin,
  borderBottomStyle: 'solid',
  borderBottomColor: tokens.colorNeutralStroke2,
});

const useStyles = makeStyles({
  mirrored: { justifyContent: 'flex-end' },
});

export function useBackBarStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const root = useRootBaseClassName();
  const classes = useStyles();
  return { root: mergeClasses(backBarClassNames.root, root, props.mirrored && classes.mirrored, props.className) };
}
