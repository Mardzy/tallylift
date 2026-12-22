import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useSyncState, type SyncOptions, type SyncScreenState } from './useSyncState';

const SyncContext = createContext<SyncScreenState | undefined>(undefined);

/** One slice of the sync screen's state. Throws outside the provider: that is a bug. */
export function useSyncContext<T>(selector: (state: SyncScreenState) => T): T {
  return useContextSelector(SyncContext, value => {
    if (!value) throw new Error('wrap the sync screen in <SyncProvider>');
    return selector(value);
  });
}

/** Holds the sync screen's state for everything inside it. */
export function SyncProvider({ children, ...options }: SyncOptions & { children: React.ReactNode }) {
  const state = useSyncState(options);
  return <SyncContext.Provider value={state}>{children}</SyncContext.Provider>;
}

/** Gives the screen a ready-made state. For tests and previews. */
export const SyncStateProvider = SyncContext.Provider;
