import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const workingLineClassNames = { root: 'tl-WorkingLine' };

const useRootStyles = makeResetStyles({
  display: 'flex',
  alignItems: 'center',
  gap: tokens.spacingHorizontalS,
  color: tokens.colorNeutralForeground3,
});

const useDotsStyles = makeResetStyles({
  display: 'inline-flex',
  gap: tokens.spacingHorizontalXS,
});

const useDotStyles = makeResetStyles({
  width: tokens.spacingHorizontalS,
  height: tokens.spacingHorizontalS,
  borderRadius: tokens.borderRadiusCircular,
  backgroundColor: tokens.colorNeutralForeground3,
  animationName: {
    '0%, 80%, 100%': { backgroundColor: tokens.colorNeutralForeground4 },
    '40%': { backgroundColor: tokens.colorNeutralForeground2 },
  },
  animationDuration: tokens.durationUltraSlow,
  animationIterationCount: 'infinite',
  '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
});

const useStyles = makeStyles({
  second: { animationDelay: tokens.durationFast },
  third: { animationDelay: tokens.durationNormal },
});

export function useWorkingLineStyles(props: { className?: string | undefined }) {
  const root = useRootStyles();
  const dots = useDotsStyles();
  const dot = useDotStyles();
  const classes = useStyles();
  return {
    root: mergeClasses(workingLineClassNames.root, root, props.className),
    dots,
    dot,
    second: mergeClasses(dot, classes.second),
    third: mergeClasses(dot, classes.third),
  };
}
