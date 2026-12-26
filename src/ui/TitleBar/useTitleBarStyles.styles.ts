import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../tokens';

export const titleBarClassNames = {
  root: 'tl-TitleBar',
  back: 'tl-TitleBar__back',
  title: 'tl-TitleBar__title',
  actions: 'tl-TitleBar__actions',
};

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  alignItems: 'center',
  columnGap: tokens.spacingHorizontalS,
  minHeight: tapTarget,
  paddingTop: tokens.spacingVerticalS,
  paddingBottom: tokens.spacingVerticalS,
  paddingInline: tokens.spacingHorizontalS,
  color: tokens.colorNeutralForeground1,
});

const useStyles = makeStyles({
  mirrored: { flexDirection: 'row-reverse' },
  back: { flexShrink: '0', minWidth: tapTarget, minHeight: tapTarget },
  title: {
    // Focused by script when the screen appears, not a control: no focus ring.
    outlineStyle: 'none',
    flexGrow: '1',
    margin: tokens.spacingVerticalNone,
    paddingInline: tokens.spacingHorizontalS,
  },
  titleMirrored: { textAlign: 'right' },
  titleCompact: { overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' },
  actions: {
    display: 'flex',
    flexShrink: '0',
    columnGap: tokens.spacingHorizontalXS,
    '& > button, & > a': { minWidth: tapTarget, minHeight: tapTarget },
  },
  actionsMirrored: { flexDirection: 'row-reverse' },
});

export function useTitleBarStyles(props: { compact: boolean; mirrored: boolean; className?: string | undefined }) {
  const base = useRootBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(titleBarClassNames.root, base, props.mirrored && classes.mirrored, props.className),
    back: mergeClasses(titleBarClassNames.back, classes.back),
    title: mergeClasses(
      titleBarClassNames.title,
      classes.title,
      props.mirrored && classes.titleMirrored,
      props.compact && classes.titleCompact,
    ),
    actions: mergeClasses(titleBarClassNames.actions, classes.actions, props.mirrored && classes.actionsMirrored),
  };
}
