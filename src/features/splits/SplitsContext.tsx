import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useSplitsState, type SplitsOptions, type SplitsState } from './useSplitsState';

const SplitsContext = createContext<SplitsState | undefined>(undefined);

/** One slice of the Splits list's state. Throws outside the provider: that is a bug. */
export function useSplitsContext<T>(selector: (state: SplitsState) => T): T {
  return useContextSelector(SplitsContext, value => {
    if (!value) throw new Error('wrap the Splits screen in <SplitsProvider>');
    return selector(value);
  });
}

/** Holds the Splits list's state for everything inside it. */
export function SplitsProvider({ children, ...options }: SplitsOptions & { children: React.ReactNode }) {
  const state = useSplitsState(options);
  return <SplitsContext.Provider value={state}>{children}</SplitsContext.Provider>;
}

/** Gives the screen a ready-made state. For tests and previews. */
export const SplitsStateProvider = SplitsContext.Provider;
