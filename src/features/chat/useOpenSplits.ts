import * as React from 'react';
import { chatStore } from './useChatStore';

/** The route of Splits, where the plan editor takes over. */
export const SPLITS_HASH = '#/splits';

/** Open on a started split's line: closes the AI coach and goes to Splits. Back goes up as usual. */
export function useOpenSplits(): () => void {
  return React.useCallback(() => {
    chatStore.getState().close();
    location.hash = SPLITS_HASH;
  }, []);
}
