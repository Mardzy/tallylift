import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const chevronIconClassNames = { root: 'tl-ChevronIcon' };

const useRootBaseClassName = makeResetStyles({
  flexShrink: '0',
  fontSize: tokens.fontSizeBase500,
});

const useStyles = makeStyles({
  left: { transform: 'scaleX(-1)' },
});

export function useChevronIconStyles(props: { direction: 'left' | 'right'; className?: string | undefined }) {
  const base = useRootBaseClassName();
  const classes = useStyles();
  return mergeClasses(chevronIconClassNames.root, base, props.direction === 'left' && classes.left, props.className);
}
