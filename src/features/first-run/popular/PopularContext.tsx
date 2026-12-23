import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { usePopularState, type PopularState } from './usePopularState';

const PopularContext = createContext<PopularState | undefined>(undefined);

/** One slice of the guide's state. Throws outside the provider: that is a bug. */
export function usePopularContext<T>(selector: (state: PopularState) => T): T {
  return useContextSelector(PopularContext, value => {
    if (!value) throw new Error('wrap the guide in <PopularProvider>');
    return selector(value);
  });
}

export function PopularProvider({ children }: { children: React.ReactNode }) {
  const state = usePopularState();
  return <PopularContext.Provider value={state}>{children}</PopularContext.Provider>;
}
