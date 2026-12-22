// How each way the AI coach can't answer is shown (#131): the intent of its MessageBar and the one way forward.
// Codes only; `errorStrings` in strings.ts has the words (Code rule 3).
import type { ErrorCode } from '../../../lib/agent/client';
import type { ChatItem } from './items';

export type NoticeIntent = 'error' | 'warning' | 'info';
/** `retry` resends the last message, `fixKey` and `setup` open the key screens, `newConversation` clears the chat. */
export type NoticeAction = 'retry' | 'fixKey' | 'setup' | 'newConversation' | null;
export interface NoticeSpec {
  intent: NoticeIntent;
  action: NoticeAction;
}

const BY_ERROR: Record<ErrorCode, NoticeSpec> = {
  no_key: { intent: 'warning', action: 'setup' },
  bad_key: { intent: 'error', action: 'fixKey' },
  no_credit: { intent: 'error', action: 'retry' },
  offline: { intent: 'warning', action: 'retry' },
  rate_limited: { intent: 'warning', action: 'retry' },
  overloaded: { intent: 'warning', action: 'retry' },
  refused: { intent: 'info', action: null },
  too_long: { intent: 'info', action: 'newConversation' },
  unknown: { intent: 'error', action: 'retry' },
};

/** Guard refusals from the commands: only these two get a notice; the other tool failures show on their action lines. */
const BY_GUARD: Record<string, NoticeSpec> = {
  not_found: { intent: 'error', action: null },
  stale: { intent: 'warning', action: 'retry' },
};

export const STEP_LIMIT: NoticeSpec = { intent: 'info', action: null };

/** The notice an item shows, or null when it is not one. */
export function noticeFor(item: ChatItem): NoticeSpec | null {
  if (item.kind === 'error') return BY_ERROR[item.code];
  if (item.kind === 'stepLimit') return STEP_LIMIT;
  if (item.kind === 'failed') {
    if (item.read) return null;
    const spec = BY_GUARD[item.code] ?? null;
    // Undo ran no turn: Try again would send the last message, which can redo what was undone.
    return item.tool === 'undo' && spec ? { ...spec, action: null } : spec;
  }
  return null;
}
