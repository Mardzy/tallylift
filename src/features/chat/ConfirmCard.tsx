import { Badge, Body1, Body1Strong, Caption1 } from '@fluentui/react-components';
import * as React from 'react';
import { Button } from '../../ui';
import { useChatContext } from './ChatContext';
import type { ChatItem } from './items';
import { proposalText } from './proposalText';
import { confirmStrings } from './strings';
import { useConfirmCardStyles } from './useConfirmCardStyles.styles';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;

/**
 * A write that needs your OK (#176): the question, the change, Apply and Cancel. Nothing is written until Apply; both
 * buttons wait while the AI coach carries on from the choice. Apply turns the card into the action line (#175),
 * Cancel into the Cancelled line.
 */
export function ConfirmCard({ item, className }: { item: Proposal; className?: string }) {
  const resume = useChatContext(s => s.resume);
  const working = useChatContext(s => s.status === 'working');
  const classes = useConfirmCardStyles({ className });
  const { title, lines, apply, note } = proposalText(item.calls, item.reason, item.units);
  const onApply = React.useCallback(() => void resume(item.proposal, 'apply'), [resume, item.proposal]);
  const onCancel = React.useCallback(() => void resume(item.proposal, 'cancel'), [resume, item.proposal]);
  return (
    <div role="group" aria-label={title} className={classes.root}>
      <Badge appearance="outline" color="brand" shape="rounded">
        {confirmStrings.pill}
      </Badge>
      <Body1Strong as="p" className={classes.title}>
        {title}
      </Body1Strong>
      {lines.length > 0 && (
        <ul className={classes.lines}>
          {lines.map(line => (
            <li key={line}>
              <Body1>{line}</Body1>
            </li>
          ))}
        </ul>
      )}
      {note && <Caption1>{note}</Caption1>}
      <div className={classes.buttons}>
        <Button appearance="primary" disabled={working} onClick={onApply}>
          {apply}
        </Button>
        <Button disabled={working} onClick={onCancel}>
          {confirmStrings.cancel}
        </Button>
      </div>
    </div>
  );
}
