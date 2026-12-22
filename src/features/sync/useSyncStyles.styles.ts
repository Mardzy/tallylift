import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const syncClassNames = { root: 'tl-Sync', item: 'tl-Sync__item', lines: 'tl-Sync__lines' };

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

const useLinesBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalXS,
});

export function useSyncStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const item = useItemBaseClassName();
  const lines = useLinesBaseClassName();
  return {
    root: mergeClasses(syncClassNames.root, root, props.className),
    item: mergeClasses(syncClassNames.item, item),
    lines: mergeClasses(syncClassNames.lines, lines),
  };
}
