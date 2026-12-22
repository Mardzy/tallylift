import * as React from 'react';
import { Button } from '../../ui';
import { useChatContext } from './ChatContext';
import { actionLabel } from './noticeText';
import type { NoticeAction } from './notices';
import { performAction } from './setup';

/** The button of a notice: runs its action. */
export function NoticeButton({ action }: { action: Exclude<NoticeAction, null> }) {
  const retry = useChatContext(s => s.retry);
  const newConversation = useChatContext(s => s.newConversation);
  const focusComposer = useChatContext(s => s.focusComposer);
  const onClick = React.useCallback(() => {
    void performAction(action, { retry, newConversation });
    // The button goes away with its notice: keep focus in the chat.
    if (action === 'retry' || action === 'newConversation') focusComposer();
  }, [action, retry, newConversation, focusComposer]);
  return <Button onClick={onClick}>{actionLabel(action)}</Button>;
}
