import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { breakpointLarge, detailMaxWidth, listPaneWidth } from '../tokens';

export const listDetailClassNames = {
  root: 'tl-ListDetail',
  list: 'tl-ListDetail__list',
  detail: 'tl-ListDetail__detail',
};

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  columnGap: tokens.spacingHorizontalL,
  alignItems: 'flex-start',
});

const useStyles = makeStyles({
  mirrored: { flexDirection: 'row-reverse' },
  list: {
    flexGrow: '1',
    // Same as the detail pane: a long line must wrap inside the list, not widen the page (#823).
    minWidth: tokens.spacingHorizontalNone,
    [`@media (min-width: ${breakpointLarge})`]: { flexGrow: '0', flexShrink: '0', width: listPaneWidth },
  },
  detail: {
    flexGrow: '1',
    // A flex item sizes to its widest content by default: without this a long line widens the page (#770).
    minWidth: tokens.spacingHorizontalNone,
    [`@media (min-width: ${breakpointLarge})`]: { maxWidth: detailMaxWidth },
  },
});

export function useListDetailStyles(props: { mirrored: boolean; className?: string | undefined }) {
  const base = useRootBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(listDetailClassNames.root, base, props.mirrored && classes.mirrored, props.className),
    list: mergeClasses(listDetailClassNames.list, classes.list),
    detail: mergeClasses(listDetailClassNames.detail, classes.detail),
  };
}
