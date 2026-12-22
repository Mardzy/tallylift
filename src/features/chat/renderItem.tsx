import type * as React from 'react';
import { Answer } from './Answer';
import { ChatNotice } from './ChatNotice';
import type { ChatItem } from './items';
import { UserMessage } from './UserMessage';

/**
 * One transcript item. Kinds with no component yet render nothing: #175 (action lines, confirm cards), #176 and the
 * error states of #131 each add their own case here.
 */
export function renderItem(item: ChatItem): React.ReactNode {
  switch (item.kind) {
    case 'user':
      return <UserMessage key={item.key} text={item.text} />;
    case 'answer':
      return <Answer key={item.key} text={item.text} />;
    case 'error':
    case 'stepLimit':
    case 'failed':
      return <ChatNotice key={item.key} item={item} />;
    default:
      return null;
  }
}
