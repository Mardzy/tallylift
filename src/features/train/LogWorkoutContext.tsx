import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useLogWorkoutState, type LogWorkoutOptions, type LogWorkoutState } from './useLogWorkoutState';

const LogWorkoutContext = createContext<LogWorkoutState | undefined>(undefined);

/** One slice of Log a workout's state. Throws outside the provider: that is a bug. */
export function useLogWorkoutContext<T>(selector: (state: LogWorkoutState) => T): T {
  return useContextSelector(LogWorkoutContext, value => {
    if (!value) throw new Error('wrap Log a workout in <LogWorkoutProvider>');
    return selector(value);
  });
}

export function LogWorkoutProvider({ children, ...options }: LogWorkoutOptions & { children: React.ReactNode }) {
  const state = useLogWorkoutState(options);
  return <LogWorkoutContext.Provider value={state}>{children}</LogWorkoutContext.Provider>;
}
