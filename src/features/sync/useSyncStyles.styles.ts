import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const syncClassNames = { root: 'tl-Sync', item: 'tl-Sync__item' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  paddingBottom: tokens.spacingVerticalL,
  paddingInline: tokens.spacingHorizontalM,
});

const useItemBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
});

export function useSyncStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const item = useItemBaseClassName();
  return {
    root: mergeClasses(syncClassNames.root, root, props.className),
    item: mergeClasses(syncClassNames.item, item),
  };
}
