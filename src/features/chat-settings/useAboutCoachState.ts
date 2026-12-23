import * as React from 'react';
import { markAboutSeen, useCoachStore } from '../../shared/coach';

export interface AboutCoachState {
  /** Get started shows only while there is no key. */
  showGetStarted: boolean;
  getStarted: () => void;
}

export function useAboutCoachState(): AboutCoachState {
  // Not while the key is still being read, or could not be: Get started would send a person with a key to add one.
  const noKey = useCoachStore(s => s.apiKey === null && s.keyStatus === 'ready');
  // The link itself goes to the key form; this only remembers that About was read first.
  const getStarted = React.useCallback(() => markAboutSeen(), []);
  return { showGetStarted: noKey, getStarted };
}
