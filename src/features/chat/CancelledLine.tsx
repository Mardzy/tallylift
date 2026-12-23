import { Body1 } from '@fluentui/react-components';
import { CloseIcon } from './CloseIcon';
import { isBatch } from './batchText';
import { deleteText, isDelete } from './deleteText';
import { editText, isEdit } from './editText';
import type { ChatItem } from './items';
import { proposalText } from './proposalText';
import { confirmStrings } from './strings';
import { useConfirmCardStyles } from './useConfirmCardStyles.styles';

const cardText = (item: Extract<ChatItem, { kind: 'proposal' }>) => {
  if (isBatch(item)) return proposalText(item.calls, item.reason, item.units);
  if (isDelete(item.calls)) return deleteText(item.calls, item.details, item.today ?? '');
  if (isEdit(item.calls)) return editText(item.calls, item.details);
  return proposalText(item.calls, item.reason, item.units);
};

/**
 * What is left of a confirm card that wasn't applied (#176): one muted line, "<title> · Cancelled, nothing changed".
 * An Apply that failed reads "Not applied" instead ("Partly applied" when some of it could not be taken back); the notice after it says why. A status the screen reader announces.
 */
export function CancelledLine({
  item,
  className,
}: {
  item: Extract<ChatItem, { kind: 'proposal' }>;
  className?: string;
}) {
  const { title } = cardText(item);
  const classes = useConfirmCardStyles({ className });
  const failed = item.partial ? confirmStrings.partlyApplied : confirmStrings.notApplied;
  const say = item.state === 'failed' ? failed : confirmStrings.cancelled;
  return (
    <div role="status" className={classes.cancelled}>
      <CloseIcon />
      <Body1>{say({ title })}</Body1>
    </div>
  );
}
