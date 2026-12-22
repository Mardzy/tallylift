import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const noKeyChatClassNames = {
  root: 'tl-NoKeyChat',
  tile: 'tl-NoKeyChat__tile',
  buttons: 'tl-NoKeyChat__buttons',
};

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

const useButtonsStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  alignSelf: 'stretch',
  gap: tokens.spacingVerticalS,
});

const useStyles = makeStyles({
  tile: { fontSize: tokens.fontSizeHero700 },
  pitch: { color: tokens.colorNeutralForeground2 },
});

export function useNoKeyChatStyles() {
  const root = useRootStyles();
  const buttons = useButtonsStyles();
  const classes = useStyles();
  return {
    root: mergeClasses(noKeyChatClassNames.root, root),
    tile: mergeClasses(noKeyChatClassNames.tile, classes.tile),
    pitch: classes.pitch,
    buttons: mergeClasses(noKeyChatClassNames.buttons, buttons),
  };
}
