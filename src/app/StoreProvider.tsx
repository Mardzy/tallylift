import type * as React from 'react';
import { StoreContextProvider } from './storeContext';
import { useStoreProviderState } from './useStoreProviderState';

/** Opens the data folder and shares it, and its store, with the app below. */
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const state = useStoreProviderState();
  return <StoreContextProvider value={state}>{children}</StoreContextProvider>;
}
