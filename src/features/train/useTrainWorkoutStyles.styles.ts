import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { breakpointLarge, contentMaxWidth } from '../../ui/tokens';

export const trainWorkoutClassNames = { root: 'tl-TrainWorkout' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  width: '100%',
  maxWidth: contentMaxWidth,
  marginInline: 'auto',
  boxSizing: 'border-box',
  paddingInline: tokens.spacingHorizontalM,
  paddingBottom: tokens.spacingVerticalXXL,
});

const useStyles = makeStyles({
  /**
   * The workout beside its exercises needs more than the 720 px column. It is sized by the space it is given, never by its
   * content, so the AI coach panel beside Train keeps its width instead of the panes pushing it narrower.
   */
  wide: { [`@media (min-width: ${breakpointLarge})`]: { maxWidth: 'none', contain: 'inline-size' } },
  summary: {
    display: 'flex',
    justifyContent: 'space-between',
    columnGap: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground3,
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalS,
    margin: tokens.spacingHorizontalNone,
    padding: tokens.spacingHorizontalNone,
    listStyleType: 'none',
  },
  day: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalM },
  /** A superset: its name, and a bracket down the side of its exercises. */
  superset: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: tokens.spacingVerticalXS,
    listStyleType: 'none',
    paddingInlineStart: tokens.spacingHorizontalS,
    borderInlineStartStyle: 'solid',
    borderInlineStartWidth: tokens.strokeWidthThicker,
    borderInlineStartColor: tokens.colorBrandStroke1,
  },
  supersetName: { color: tokens.colorBrandForeground1, textTransform: 'uppercase' },
  foot: { color: tokens.colorNeutralForeground3 },
});

export function useTrainWorkoutStyles(props: { wide?: boolean; className?: string | undefined }) {
  const root = useRootBaseClassName();
  const classes = useStyles();
  return {
    ...classes,
    root: mergeClasses(trainWorkoutClassNames.root, root, props.wide && classes.wide, props.className),
  };
}
