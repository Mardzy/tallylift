import { errorStrings } from './strings';
import type { ChatItem } from './items';

/** The sentence a notice item says. */
export function noticeText(item: ChatItem): string {
  if (item.kind === 'stepLimit') return errorStrings.stepLimit;
  if (item.kind === 'failed' && item.tool === 'undo') return errorStrings.undoStale;
  if (item.kind === 'failed') return item.code === 'stale' ? errorStrings.stale : errorStrings.notFound;
  if (item.kind !== 'error') return '';
  switch (item.code) {
    case 'no_key':
      return errorStrings.noKey;
    case 'bad_key':
      return errorStrings.badKey;
    case 'no_credit':
      return errorStrings.noCredit;
    case 'offline':
      return errorStrings.offline;
    case 'rate_limited':
      return errorStrings.rateLimited({ seconds: item.retryAfter });
    case 'overloaded':
      return errorStrings.overloaded;
    case 'refused':
      return errorStrings.refused;
    case 'too_long':
      return errorStrings.tooLong;
    case 'unknown':
      return errorStrings.unknown;
  }
}

/** The label of the button for a notice's action. */
export function actionLabel(action: 'retry' | 'fixKey' | 'setup' | 'newConversation'): string {
  return {
    retry: errorStrings.tryAgain,
    fixKey: errorStrings.fixKey,
    setup: errorStrings.setUp,
    newConversation: errorStrings.newConversation,
  }[action];
}
