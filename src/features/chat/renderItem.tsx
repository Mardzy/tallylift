import type * as React from 'react';
import { ActionLine } from './ActionLine';
import { Answer } from './Answer';
import { BatchCard } from './BatchCard';
import { isBatch } from './batchText';
import { CancelledLine } from './CancelledLine';
import { ChatNotice } from './ChatNotice';
import { ConfirmCard } from './ConfirmCard';
import { DeleteCard } from './DeleteCard';
import { DiffCard } from './DiffCard';
import { isEdit } from './editText';
import { isDelete } from './deleteText';
import type { ChatItem } from './items';
import { SplitCard } from './SplitCard';
import { UserMessage } from './UserMessage';

/** A card for one new split gets the split card (#178). */
const isSplit = (item: Extract<ChatItem, { kind: 'proposal' }>) =>
  item.calls.length === 1 && item.calls[0]?.tool === 'create_split';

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
      if (item.state === 'waiting') {
        if (isBatch(item)) return <BatchCard key={item.key} item={item} />;
        if (isDelete(item.calls)) return <DeleteCard key={item.key} item={item} />;
        if (isEdit(item.calls)) return <DiffCard key={item.key} item={item} />;
        return isSplit(item) ? <SplitCard key={item.key} item={item} /> : <ConfirmCard key={item.key} item={item} />;
      }
      return item.state === 'applied' ? null : <CancelledLine key={item.key} item={item} />;
    case 'error':
    case 'stepLimit':
    case 'failed':
      return <ChatNotice key={item.key} item={item} />;
    default:
      return null;
  }
}
