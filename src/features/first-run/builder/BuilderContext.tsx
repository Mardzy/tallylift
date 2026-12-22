import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import type { ExerciseNames } from '../../../../lib/types';
import { useBuilderState, type BuilderState } from './useBuilderState';

const BuilderContext = createContext<BuilderState | undefined>(undefined);

/** One slice of the builder's state. Throws outside the provider: that is a bug. */
export function useBuilderContext<T>(selector: (state: BuilderState) => T): T {
  return useContextSelector(BuilderContext, value => {
    if (!value) throw new Error('wrap the builder in <BuilderProvider>');
    return selector(value);
  });
}

export function BuilderProvider({ children, library }: { children: React.ReactNode; library: ExerciseNames }) {
  const state = useBuilderState(library);
  return <BuilderContext.Provider value={state}>{children}</BuilderContext.Provider>;
}
