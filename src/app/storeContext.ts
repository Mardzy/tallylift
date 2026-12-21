import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { StoreProviderState } from './useStoreProviderState';

const StoreContext = createContext<StoreProviderState | undefined>(undefined);

/** Gives `useStoreContext` its value: see StoreProvider. */
export const StoreContextProvider = StoreContext.Provider;

/** One slice of the data folder and its store. Throws outside the provider: that is a bug. */
export function useStoreContext<T>(selector: (value: StoreProviderState) => T): T {
  return useContextSelector(StoreContext, value => {
    if (!value) throw new Error('wrap the app in <StoreProvider>');
    return selector(value);
  });
}

/** The data folder's store. For state hooks only (Code rule 5); throws while no folder is open. */
export function useStore() {
  const store = useStoreContext(s => s.store);
  if (!store) throw new Error('no data folder is open');
  return store;
}
