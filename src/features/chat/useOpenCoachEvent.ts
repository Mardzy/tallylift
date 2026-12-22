import * as React from 'react';
import { openerOf, OPEN_COACH_EVENT } from '../../shared/coach';
import { chatStore } from './useChatStore';

/** Opens the AI coach when another feature asks (Train's menu), with focus going back to what asked. */
export function useOpenCoachEvent(): void {
  React.useEffect(() => {
    const onOpen = (event: Event) => {
      chatStore.getState().open();
      const opener = openerOf(event);
      if (opener) chatStore.setState({ opener });
    };
    window.addEventListener(OPEN_COACH_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_COACH_EVENT, onOpen);
  }, []);
}
