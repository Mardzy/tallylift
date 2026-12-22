import type * as React from 'react';
import { ActionLine } from './ActionLine';
import { Answer } from './Answer';
import { ChatNotice } from './ChatNotice';
import type { ChatItem } from './items';
import { UserMessage } from './UserMessage';

/**
 * One transcript item. Kinds with no component yet render nothing: #176 (confirm cards) adds its case here.
 */
export function renderItem(item: ChatItem): React.ReactNode {
  switch (item.kind) {
    case 'user':
      return <UserMessage key={item.key} text={item.text} />;
    case 'answer':
      return <Answer key={item.key} text={item.text} />;
    case 'action':
      return <ActionLine key={item.key} item={item} />;
    case 'error':
    case 'stepLimit':
    case 'failed':
      return <ChatNotice key={item.key} item={item} />;
    default:
      return null;
  }
}
