import { Badge, Body1, Body1Strong, Caption1 } from '@fluentui/react-components';
import * as React from 'react';
import { Button } from '../../ui';
import { useChatContext } from './ChatContext';
import { editText } from './editText';
import type { ChatItem } from './items';
import { confirmStrings, editStrings } from './strings';
import { useConfirmCardStyles } from './useConfirmCardStyles.styles';
import { useDiffCardStyles } from './useDiffCardStyles.styles';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;

/**
 * A change to one session or to the rotation (#179): the confirm card (#176) with what changes as − and + lines, the
 * way the split holds it now (not the way the model remembers it). Nothing is written until Apply; if the split moved
 * on behind the card, Apply refreshes it, says so, and waits. Apply turns the card into the action line (#175) with Undo,
 * Cancel into the Cancelled line.
 */
export function DiffCard({ item, className }: { item: Proposal; className?: string }) {
  const resume = useChatContext(s => s.resume);
  const working = useChatContext(s => s.status === 'working');
  const classes = useConfirmCardStyles({ className });
  const diff = useDiffCardStyles();
  const { title, lines, notes } = editText(item.calls, item.details);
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
          {lines.map((line, i) => (
            <li key={`${i}${line.sign}${line.text}`} className={line.sign === 'add' ? diff.add : diff.remove}>
              <Body1>{line.sign === 'add' ? '+' : '−'}</Body1>
              <Body1>{line.text}</Body1>
            </li>
          ))}
        </ul>
      )}
      {notes.length > 0 && (
        <div className={diff.notes}>
          {notes.map(note => (
            <Caption1 key={note}>{note}</Caption1>
          ))}
        </div>
      )}
      {item.changed && <Caption1 role="status">{editStrings.changed}</Caption1>}
      <div className={classes.buttons}>
        <Button appearance="primary" disabled={working} onClick={onApply}>
          {confirmStrings.apply}
        </Button>
        <Button disabled={working} onClick={onCancel}>
          {confirmStrings.cancel}
        </Button>
      </div>
    </div>
  );
}
