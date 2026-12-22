import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { ResultsState } from './useResultsState';

const ResultsContext = createContext<ResultsState | undefined>(undefined);

export const ResultsProvider = ResultsContext.Provider;

/** One slice of Results' state. Throws outside its provider: that is a bug. */
export function useResultsContext<T>(selector: (value: ResultsState) => T): T {
  return useContextSelector(ResultsContext, value => {
    if (!value) throw new Error('wrap the screen in <ResultsProvider>');
    return selector(value);
  });
}
