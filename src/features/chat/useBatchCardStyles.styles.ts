import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { batchCardMaxHeight } from '../../ui/tokens';

export const batchCardClassNames = {
  scroll: 'tl-BatchCard__scroll',
  list: 'tl-BatchCard__list',
};

const useScrollStyles = makeResetStyles({
  boxSizing: 'border-box',
  width: '100%',
  maxHeight: batchCardMaxHeight,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  overflowWrap: 'anywhere',
});

const useListStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  margin: tokens.spacingVerticalNone,
  padding: tokens.spacingHorizontalNone,
  listStyleType: 'none',
});

export function useBatchCardStyles() {
  return {
    scroll: mergeClasses(batchCardClassNames.scroll, useScrollStyles()),
    list: mergeClasses(batchCardClassNames.list, useListStyles()),
  };
}
