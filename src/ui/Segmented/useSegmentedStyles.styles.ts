import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const segmentedClassNames = { root: 'tl-Segmented' };

const useBaseClassName = makeResetStyles({
  display: 'flex',
  flexWrap: 'wrap',
  gap: tokens.spacingHorizontalM,
});

const useStyles = makeStyles({
  checked: {
    backgroundColor: tokens.colorNeutralBackgroundInverted,
    color: tokens.colorNeutralForegroundInverted,
    borderTopColor: tokens.colorNeutralBackgroundInverted,
    borderRightColor: tokens.colorNeutralBackgroundInverted,
    borderBottomColor: tokens.colorNeutralBackgroundInverted,
    borderLeftColor: tokens.colorNeutralBackgroundInverted,
    ':hover': {
      backgroundColor: tokens.colorNeutralBackgroundInverted,
      color: tokens.colorNeutralForegroundInverted,
      borderTopColor: tokens.colorNeutralBackgroundInverted,
      borderRightColor: tokens.colorNeutralBackgroundInverted,
      borderBottomColor: tokens.colorNeutralBackgroundInverted,
      borderLeftColor: tokens.colorNeutralBackgroundInverted,
    },
    ':hover:active': {
      backgroundColor: tokens.colorNeutralBackgroundInverted,
      color: tokens.colorNeutralForegroundInverted,
    },
  },
});

export function useSegmentedStyles(props: { className?: string | undefined }) {
  const base = useBaseClassName();
  const classes = useStyles();
  return { root: mergeClasses(segmentedClassNames.root, base, props.className), checked: classes.checked };
}
