import type * as React from 'react';
import { ActionLine } from './ActionLine';
import { Answer } from './Answer';
import { CancelledLine } from './CancelledLine';
import { ChatNotice } from './ChatNotice';
import { ConfirmCard } from './ConfirmCard';
import type { ChatItem } from './items';
import { UserMessage } from './UserMessage';

/**
 * One transcript item. An applied proposal renders nothing: its action line (#175) follows it.
 */
export function renderItem(item: ChatItem): React.ReactNode {
  switch (item.kind) {
    case 'user':
      return <UserMessage key={item.key} text={item.text} />;
    case 'answer':
      return <Answer key={item.key} text={item.text} />;
    case 'action':
      return <ActionLine key={item.key} item={item} />;
    case 'proposal':
      if (item.state === 'waiting') return <ConfirmCard key={item.key} item={item} />;
      return item.state === 'applied' ? null : <CancelledLine key={item.key} item={item} />;
    case 'error':
    case 'stepLimit':
    case 'failed':
      return <ChatNotice key={item.key} item={item} />;
    default:
      return null;
  }
}
