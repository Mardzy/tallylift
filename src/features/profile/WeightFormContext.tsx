import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useWeightFormState, type WeightFormOptions, type WeightFormState } from './useWeightFormState';

const WeightFormContext = createContext<WeightFormState | undefined>(undefined);

/** One slice of the bodyweight form's state. Throws outside the provider: that is a bug. */
export function useWeightFormContext<T>(selector: (state: WeightFormState) => T): T {
  return useContextSelector(WeightFormContext, value => {
    if (!value) throw new Error('wrap the bodyweight form in <WeightFormProvider>');
    return selector(value);
  });
}

export function WeightFormProvider({ children, ...options }: WeightFormOptions & { children: React.ReactNode }) {
  const state = useWeightFormState(options);
  return <WeightFormContext.Provider value={state}>{children}</WeightFormContext.Provider>;
}
