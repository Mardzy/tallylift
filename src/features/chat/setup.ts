import { setReturnTo } from '../../shared/coach';
import { chatStore } from './useChatStore';

/** Where the key setup lives: the AI coach screen (with About) and the key form. */
export const SETUP_HASH = '#/more/coach';
export const KEY_HASH = '#/more/coach/key';

/** Close the chat and open a setup screen, which returns to the screen the person came from. */
export function openSetup(target: typeof SETUP_HASH | typeof KEY_HASH): void {
  setReturnTo(location.hash);
  chatStore.getState().close();
  location.hash = target;
}

/** What a notice's button does: retry and new conversation are the chat's own, the others open a setup screen. */
export function performAction(
  action: 'retry' | 'fixKey' | 'setup' | 'newConversation',
  own: { retry: () => Promise<void>; newConversation: () => void },
): Promise<void> | void {
  if (action === 'retry') return own.retry();
  if (action === 'newConversation') return own.newConversation();
  return openSetup(action === 'fixKey' ? KEY_HASH : SETUP_HASH);
}
