import { makeResetStyles, makeStyles, tokens } from '@fluentui/react-components';

export const flagsScreenClassNames = { root: 'tl-FlagsScreen', list: 'tl-FlagsScreen__list' };

export const useFlagsScreenRootStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  gap: tokens.spacingVerticalL,
});

export const useFlagsScreenStyles = makeStyles({
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    margin: tokens.spacingVerticalNone,
    padding: tokens.spacingHorizontalNone,
    listStyleType: 'none',
  },
  row: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  meta: { color: tokens.colorNeutralForeground3 },
});
