import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useSlotFormState, type SlotFormOptions, type SlotFormState } from './useSlotFormState';

const SlotFormContext = createContext<SlotFormState | undefined>(undefined);

/** One slice of the slot form's state. Throws outside the provider: that is a bug. */
export function useSlotFormContext<T>(selector: (state: SlotFormState) => T): T {
  return useContextSelector(SlotFormContext, value => {
    if (!value) throw new Error('wrap the slot form in <SlotFormProvider>');
    return selector(value);
  });
}

/** Holds the slot form's state for everything inside it. */
export function SlotFormProvider({ children, ...options }: SlotFormOptions & { children: React.ReactNode }) {
  const state = useSlotFormState(options);
  return <SlotFormContext.Provider value={state}>{children}</SlotFormContext.Provider>;
}
