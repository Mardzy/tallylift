import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useQuickAddState, type QuickAddOptions, type QuickAddState } from './useQuickAddState';

const QuickAddContext = createContext<QuickAddState | undefined>(undefined);

/** One slice of Quick add's state. Throws outside the provider: that is a bug. */
export function useQuickAddContext<T>(selector: (state: QuickAddState) => T): T {
  return useContextSelector(QuickAddContext, value => {
    if (!value) throw new Error('wrap Quick add in <QuickAddProvider>');
    return selector(value);
  });
}

export function QuickAddProvider({ children, ...options }: QuickAddOptions & { children: React.ReactNode }) {
  const state = useQuickAddState(options);
  return <QuickAddContext.Provider value={state}>{children}</QuickAddContext.Provider>;
}
