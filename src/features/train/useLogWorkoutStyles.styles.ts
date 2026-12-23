import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const logWorkoutClassNames = { root: 'tl-LogWorkout', row: 'tl-LogWorkoutRow' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

const useRowBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  padding: tokens.spacingHorizontalM,
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  borderRadius: tokens.borderRadiusLarge,
  backgroundColor: tokens.colorNeutralBackground1,
});

const useStyles = makeStyles({
  buttons: { display: 'flex', columnGap: tokens.spacingHorizontalS },
  button: { flex: 'auto', minWidth: tokens.spacingHorizontalNone },
  mirrored: { flexDirection: 'row-reverse' },
});

export function useLogWorkoutStyles(props: { mirrored?: boolean; className?: string | undefined }) {
  const root = useRootBaseClassName();
  const row = useRowBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(logWorkoutClassNames.root, root, props.className),
    row: mergeClasses(logWorkoutClassNames.row, row),
    buttons: mergeClasses(classes.buttons, props.mirrored && classes.mirrored),
    button: classes.button,
  };
}
