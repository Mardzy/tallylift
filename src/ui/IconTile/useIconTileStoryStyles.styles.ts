import { makeStyles, tokens } from '@fluentui/react-components';

export const useIconTileStoryStyles = makeStyles({
  list: {
    display: 'flex',
    flexWrap: 'wrap',
    columnGap: tokens.spacingHorizontalL,
    rowGap: tokens.spacingVerticalL,
    listStyleType: 'none',
    margin: tokens.spacingVerticalNone,
    padding: tokens.spacingHorizontalNone,
  },
  item: { textAlign: 'center' },
});
