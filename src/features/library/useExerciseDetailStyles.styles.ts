import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { contentMaxWidth, tapTarget } from '../../ui/tokens';

export const exerciseDetailClassNames = {
  root: 'tl-ExerciseDetail',
  chart: 'tl-ExerciseDetail__chart',
};

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  maxWidth: contentMaxWidth,
  paddingInline: tokens.spacingHorizontalM,
  paddingBottom: tokens.spacingVerticalL,
});

const useStyles = makeStyles({
  headingMirrored: { flexDirection: 'row-reverse' },
  heading: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: tokens.spacingHorizontalM,
    paddingInline: tokens.spacingHorizontalM,
    paddingBottom: tokens.spacingVerticalM,
  },
  section: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalS },
  note: { color: tokens.colorNeutralForeground2 },
  description: { whiteSpace: 'pre-wrap', paddingInline: tokens.spacingHorizontalM },
  linkRow: {
    display: 'flex',
    alignItems: 'center',
    minHeight: tapTarget,
    paddingInline: tokens.spacingHorizontalM,
    borderBottomWidth: tokens.strokeWidthThin,
    borderBottomStyle: 'solid',
    borderBottomColor: tokens.colorNeutralStroke2,
    ':last-child': { borderBottomStyle: 'none' },
  },
  chartBox: {
    paddingInline: tokens.spacingHorizontalM,
    paddingBlock: tokens.spacingVerticalM,
    backgroundColor: tokens.colorNeutralCardBackground,
    borderRadius: tokens.borderRadius2XLarge,
    borderTopWidth: tokens.strokeWidthThin,
    borderRightWidth: tokens.strokeWidthThin,
    borderBottomWidth: tokens.strokeWidthThin,
    borderLeftWidth: tokens.strokeWidthThin,
    borderTopStyle: 'solid',
    borderRightStyle: 'solid',
    borderBottomStyle: 'solid',
    borderLeftStyle: 'solid',
    borderTopColor: tokens.colorNeutralStroke2,
    borderRightColor: tokens.colorNeutralStroke2,
    borderBottomColor: tokens.colorNeutralStroke2,
    borderLeftColor: tokens.colorNeutralStroke2,
  },
  svg: { width: '100%', height: 'auto', display: 'block' },
  line: {
    fill: 'none',
    stroke: tokens.colorBrandForeground1,
    strokeWidth: tokens.strokeWidthThicker,
    strokeLinejoin: 'round',
    strokeLinecap: 'round',
  },
  dot: { fill: tokens.colorBrandForeground1 },
});

export function useExerciseDetailStyles(props: { className?: string | undefined; mirrored?: boolean } = {}) {
  const root = useRootBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(exerciseDetailClassNames.root, root, props.className),
    heading: mergeClasses(classes.heading, props.mirrored && classes.headingMirrored),
    section: classes.section,
    note: classes.note,
    description: classes.description,
    linkRow: classes.linkRow,
    chartBox: mergeClasses(exerciseDetailClassNames.chart, classes.chartBox),
    svg: classes.svg,
    line: classes.line,
    dot: classes.dot,
  };
}
