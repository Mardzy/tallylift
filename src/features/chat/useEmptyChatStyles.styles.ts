import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const emptyChatClassNames = { root: 'tl-EmptyChat', tile: 'tl-EmptyChat__tile', chips: 'tl-EmptyChat__chips' };

const useRootStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  rowGap: tokens.spacingVerticalM,
  paddingBlock: tokens.spacingVerticalXXL,
  paddingInline: tokens.spacingHorizontalXL,
  textAlign: 'center',
  color: tokens.colorNeutralForeground1,
  '& > h3': { margin: tokens.spacingVerticalNone },
});

const useChipsStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  alignSelf: 'stretch',
  gap: tokens.spacingVerticalS,
  margin: tokens.spacingVerticalNone,
  padding: tokens.spacingVerticalNone,
  listStyleType: 'none',
  '& button': { width: '100%', justifyContent: 'flex-start', fontWeight: tokens.fontWeightRegular },
});

const useStyles = makeStyles({
  tile: { fontSize: tokens.fontSizeHero700 },
  rule: { color: tokens.colorNeutralForeground2 },
});

export function useEmptyChatStyles(props: { className?: string | undefined }) {
  const root = useRootStyles();
  const chips = useChipsStyles();
  const classes = useStyles();
  return {
    root: mergeClasses(emptyChatClassNames.root, root, props.className),
    tile: mergeClasses(emptyChatClassNames.tile, classes.tile),
    rule: classes.rule,
    chips: mergeClasses(emptyChatClassNames.chips, chips),
  };
}
