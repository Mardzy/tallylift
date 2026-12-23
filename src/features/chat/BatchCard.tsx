import { Body1, Caption1 } from '@fluentui/react-components';
import { batchLines } from './batchText';
import { ConfirmCard } from './ConfirmCard';
import type { ChatItem } from './items';
import { batchStrings } from './strings';
import { useBatchCardStyles } from './useBatchCardStyles.styles';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;

/**
 * The writes past the 20-a-message limit (#180): the confirm card (#176) titled "12 more changes", with every change
 * in a list that scrolls inside the card so Apply and Cancel stay in view. Not an error. Nothing is written until
 * Apply; Apply writes them all as one action with one Undo, Cancel writes none. If a delete or edit in the list no
 * longer matches the file when Apply is tapped, the card is refreshed and says so instead.
 */
export function BatchCard({ item, className }: { item: Proposal; className?: string }) {
  const classes = useBatchCardStyles();
  const lines = batchLines(item);
  return (
    <ConfirmCard item={item} {...(className !== undefined && { className })}>
      <div role="region" aria-label={batchStrings.listLabel} tabIndex={0} className={classes.scroll}>
        <ul className={classes.list}>
          {lines.map((line, i) => (
            <li key={`${i}${line}`}>
              <Body1>{line}</Body1>
            </li>
          ))}
        </ul>
      </div>
      {item.changed && <Caption1 role="status">{batchStrings.changed}</Caption1>}
    </ConfirmCard>
  );
}
