import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import type { TrainScreenState } from './useTrainScreenState';

const TrainContext = createContext<TrainScreenState | undefined>(undefined);

/** One slice of Train's state. Throws outside the provider: that is a bug. */
export function useTrainContext<T>(selector: (state: TrainScreenState) => T): T {
  return useContextSelector(TrainContext, value => {
    if (!value) throw new Error('wrap Train in <TrainProvider>');
    return selector(value);
  });
}

/** Gives everything inside it Train's state. */
export function TrainProvider({ value, children }: { value: TrainScreenState; children: React.ReactNode }) {
  return <TrainContext.Provider value={value}>{children}</TrainContext.Provider>;
}
