import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useSessionFormState, type SessionFormOptions, type SessionFormState } from './useSessionFormState';

const SessionFormContext = createContext<SessionFormState | undefined>(undefined);

/** One slice of the session form's state. Throws outside the provider: that is a bug. */
export function useSessionFormContext<T>(selector: (state: SessionFormState) => T): T {
  return useContextSelector(SessionFormContext, value => {
    if (!value) throw new Error('wrap the session form in <SessionFormProvider>');
    return selector(value);
  });
}

export function SessionFormProvider({ children, ...options }: SessionFormOptions & { children: React.ReactNode }) {
  const state = useSessionFormState(options);
  return <SessionFormContext.Provider value={state}>{children}</SessionFormContext.Provider>;
}
