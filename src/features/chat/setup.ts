import { setReturnTo } from '../../shared/coach';
import { chatStore } from './useChatStore';

/** The key form; it sends a first-time visitor through About first and comes back to it. */
export const KEY_HASH = '#/more/coach/key';

/** Close the chat and open the key setup, which returns to this screen with the chat open again. */
export function openSetup(): void {
  setReturnTo(location.hash, { reopenChat: true });
  chatStore.getState().close();
  location.hash = KEY_HASH;
}

/** What a notice's button does: retry and new conversation are the chat's own, the others open the key setup. */
export function performAction(
  action: 'retry' | 'fixKey' | 'setup' | 'newConversation',
  own: { retry: () => Promise<void>; newConversation: () => void },
): Promise<void> | void {
  if (action === 'retry') return own.retry();
  if (action === 'newConversation') return own.newConversation();
  return openSetup();
}
