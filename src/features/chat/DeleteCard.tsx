import { Badge, Body1, Body1Strong, Caption1 } from '@fluentui/react-components';
import * as React from 'react';
import { Button } from '../../ui';
import { useChatContext } from './ChatContext';
import { deleteText } from './deleteText';
import type { ChatItem } from './items';
import { confirmStrings, deleteStrings } from './strings';
import { TrashIcon } from './TrashIcon';
import { useDeleteCardStyles } from './useDeleteCardStyles.styles';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;

/**
 * A write that removes something (#177): the confirm card (#176) in the danger style. A danger border and pill, what
 * goes in the body, and Delete as a danger outline button with the trash icon (never the accent fill) beside Cancel.
 * Nothing is deleted until Delete; Delete turns the card into the action line (#175) with Undo, Cancel into the
 * Cancelled line.
 */
export function DeleteCard({ item, className }: { item: Proposal; className?: string }) {
  const resume = useChatContext(s => s.resume);
  const working = useChatContext(s => s.status === 'working');
  const classes = useDeleteCardStyles({ className });
  const { title, lines } = deleteText(item.calls, item.details, item.today ?? '');
  const onDelete = React.useCallback(() => void resume(item.proposal, 'apply'), [resume, item.proposal]);
  const onCancel = React.useCallback(() => void resume(item.proposal, 'cancel'), [resume, item.proposal]);
  return (
    <div role="group" aria-label={title} className={classes.root}>
      <Badge appearance="outline" color="danger" shape="rounded">
        {deleteStrings.pill}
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
      {item.changed && <Caption1 role="status">{deleteStrings.changed}</Caption1>}
      <div className={classes.buttons}>
        <Button
          appearance="outline"
          icon={<TrashIcon />}
          className={classes.delete}
          disabled={working}
          onClick={onDelete}
        >
          {deleteStrings.delete}
        </Button>
        <Button disabled={working} onClick={onCancel}>
          {confirmStrings.cancel}
        </Button>
      </div>
    </div>
  );
}
