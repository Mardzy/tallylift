import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import type { TrainScreenState } from './useTrainScreenState';

/** What the workout itself needs, and what a past day (`DayView`) provides too: the day's state and the settings. */
export type TrainCoreState = Pick<TrainScreenState, 'train' | 'units' | 'mirrored' | 'store'> & {
  /** A past day opened from Results, not today's workout. */
  past?: boolean;
  /** The warm-up setting: off unless turned on (#971). */
  warmups?: boolean;
};

const TrainContext = createContext<TrainScreenState | TrainCoreState | undefined>(undefined);

/** One slice of the workout's state, on Train's screen and on a past day. Throws outside the provider: that is a bug. */
export function useTrainContext<T>(selector: (state: TrainCoreState) => T): T {
  return useContextSelector(TrainContext, value => {
    if (!value) throw new Error('wrap Train in <TrainProvider>');
    return selector(value);
  });
}

/** One slice of Train's screen state: sheets, the split, the swap. Only for components that sit on Train's screen. */
export function useTrainScreenContext<T>(selector: (state: TrainScreenState) => T): T {
  return useContextSelector(TrainContext, value => {
    if (!value) throw new Error('wrap Train in <TrainProvider>');
    // A past day (`DayView`) provides only the core state, and nothing on it uses this hook.
    return selector(value as TrainScreenState);
  });
}

/** Gives everything inside it Train's state. */
export function TrainProvider({
  value,
  children,
}: {
  value: TrainScreenState | TrainCoreState;
  children: React.ReactNode;
}) {
  return <TrainContext.Provider value={value}>{children}</TrainContext.Provider>;
}
