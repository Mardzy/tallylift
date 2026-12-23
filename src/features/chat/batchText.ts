// What the batch card lists (#180): one line for each write that waited past the 20-a-message limit, worded the way
// that write's own card words its question (a delete as the delete card does, a session edit as the diff card does).
import { deleteText, isDelete } from './deleteText';
import { editText, isEdit } from './editText';
import type { CardDetail, ChatItem, ProposalCall } from './items';
import { proposalText } from './proposalText';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;

/** True for the card of writes past the cap. */
export const isBatch = (item: Proposal): boolean => item.reason === 'write_cap';

const asLine = (title: string) => title.replace(/\?$/, '');

/** One line for a call, from what it would change (`detail`) when the card looked it up. */
function lineFor(call: ProposalCall, detail: CardDetail | null | undefined, item: Proposal): string {
  if (isDelete([call])) return asLine(deleteText([call], [detail ?? null], item.today ?? '').title);
  if (isEdit([call])) return asLine(editText([call], [detail ?? null]).title);
  return asLine(proposalText([call], 'confirm_tier', item.units).title);
}

/** The lines of the card, in the order the writes were asked. */
export function batchLines(item: Proposal): string[] {
  return item.calls.map((call, i) => lineFor(call, item.details?.[i], item));
}
