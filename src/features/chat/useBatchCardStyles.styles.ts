import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { batchCardMaxHeight } from '../../ui/tokens';

export const batchCardClassNames = {
  list: 'tl-BatchCard__list',
};

const useListStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
  width: '100%',
  maxHeight: batchCardMaxHeight,
  margin: tokens.spacingVerticalNone,
  padding: tokens.spacingHorizontalNone,
  listStyleType: 'none',
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  overflowWrap: 'anywhere',
});

export function useBatchCardStyles() {
  return { list: mergeClasses(batchCardClassNames.list, useListStyles()) };
}
