import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const chatConversationClassNames = { root: 'tl-ChatConversation', main: 'tl-ChatConversation__main' };

const useRootStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  flex: 'auto',
  minHeight: tokens.spacingVerticalNone,
});

const useMainStyles = makeResetStyles({
  flex: 'auto',
  minHeight: tokens.spacingVerticalNone,
  overflowY: 'auto',
});

export function useChatConversationStyles() {
  const root = useRootStyles();
  const main = useMainStyles();
  return {
    root: mergeClasses(chatConversationClassNames.root, root),
    main: mergeClasses(chatConversationClassNames.main, main),
  };
}
