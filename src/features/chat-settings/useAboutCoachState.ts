import * as React from 'react';
import { markAboutSeen, useCoachStore } from '../../shared/coach';

export interface AboutCoachState {
  /** Get started shows only while there is no key. */
  showGetStarted: boolean;
  getStarted: () => void;
}

export function useAboutCoachState(): AboutCoachState {
  const hasKey = useCoachStore(s => s.apiKey !== null);
  // The link itself goes to the key form; this only remembers that About was read first.
  const getStarted = React.useCallback(() => markAboutSeen(), []);
  return { showGetStarted: !hasKey, getStarted };
}
