import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useAddActivityState, type AddActivityOptions, type AddActivityState } from './useAddActivityState';

const AddActivityContext = createContext<AddActivityState | undefined>(undefined);

/** One slice of Add activity's state. Throws outside the provider: that is a bug. */
export function useAddActivityContext<T>(selector: (state: AddActivityState) => T): T {
  return useContextSelector(AddActivityContext, value => {
    if (!value) throw new Error('wrap Add activity in <AddActivityProvider>');
    return selector(value);
  });
}

export function AddActivityProvider({ children, ...options }: AddActivityOptions & { children: React.ReactNode }) {
  const state = useAddActivityState(options);
  return <AddActivityContext.Provider value={state}>{children}</AddActivityContext.Provider>;
}
