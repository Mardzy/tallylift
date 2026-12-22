import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const chatNoticeClassNames = { root: 'tl-ChatNotice', picks: 'tl-ChatNotice__picks' };

const useRootStyles = makeResetStyles({ marginBlock: tokens.spacingVerticalS });

const usePicksStyles = makeResetStyles({
  display: 'flex',
  flexWrap: 'wrap',
  gap: tokens.spacingHorizontalS,
  marginBlockStart: tokens.spacingVerticalS,
});

export function useChatNoticeStyles(props: { className?: string | undefined }) {
  const root = useRootStyles();
  const picks = usePicksStyles();
  return {
    root: mergeClasses(chatNoticeClassNames.root, root, props.className),
    picks: mergeClasses(chatNoticeClassNames.picks, picks),
  };
}
