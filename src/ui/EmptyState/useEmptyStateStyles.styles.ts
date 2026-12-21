import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { contentMaxWidth } from '../tokens';

export const emptyStateClassNames = { root: 'tl-EmptyState', icon: 'tl-EmptyState__icon', text: 'tl-EmptyState__text' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  rowGap: tokens.spacingVerticalM,
  paddingTop: tokens.spacingVerticalXXL,
  paddingBottom: tokens.spacingVerticalXXL,
  paddingInline: tokens.spacingHorizontalXL,
  textAlign: 'center',
  color: tokens.colorNeutralForeground1,
  '& > h2': { margin: tokens.spacingVerticalNone },
});

const useStyles = makeStyles({
  icon: { fontSize: tokens.fontSizeHero800, color: tokens.colorNeutralForeground3 },
  text: { maxWidth: contentMaxWidth, color: tokens.colorNeutralForeground2 },
});

export function useEmptyStateStyles(props: { className?: string | undefined }) {
  const base = useRootBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(emptyStateClassNames.root, base, props.className),
    icon: mergeClasses(emptyStateClassNames.icon, classes.icon),
    text: mergeClasses(emptyStateClassNames.text, classes.text),
  };
}
