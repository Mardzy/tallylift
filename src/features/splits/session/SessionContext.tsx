import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useSessionState, type SessionOptions, type SessionState } from './useSessionState';

const SessionContext = createContext<SessionState | undefined>(undefined);

/** One slice of the session screen's state. Throws outside the provider: that is a bug. */
export function useSessionContext<T>(selector: (state: SessionState) => T): T {
  return useContextSelector(SessionContext, value => {
    if (!value) throw new Error('wrap the session screen in <SessionProvider>');
    return selector(value);
  });
}

/** Holds the session screen's state for everything inside it. */
export function SessionProvider({ children, ...options }: SessionOptions & { children: React.ReactNode }) {
  const state = useSessionState(options);
  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}

/** Gives the screen a ready-made state. For tests and previews. */
export const SessionStateProvider = SessionContext.Provider;
