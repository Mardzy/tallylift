import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const chatFrameClassNames = { root: 'tl-ChatFrame', content: 'tl-ChatFrame__content' };

const useStyles = makeStyles({
  beside: { display: 'flex' },
  mirrored: { flexDirection: 'row-reverse' },
  content: { flex: 'auto', minWidth: tokens.spacingHorizontalNone },
});

export function useChatFrameStyles(props: { beside: boolean; mirrored: boolean }) {
  const classes = useStyles();
  return {
    root: mergeClasses(
      chatFrameClassNames.root,
      props.beside && classes.beside,
      props.beside && props.mirrored && classes.mirrored,
    ),
    content: mergeClasses(chatFrameClassNames.content, props.beside && classes.content),
  };
}
