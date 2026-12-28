import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { ProgressState } from './useProgressState';

const ProgressContext = createContext<ProgressState | undefined>(undefined);

export const ProgressProvider = ProgressContext.Provider;

/** One slice of the state of Records or Weekly sets. Throws outside its provider: that is a bug. */
export function useProgressContext<T>(selector: (value: ProgressState) => T): T {
  return useContextSelector(ProgressContext, value => {
    if (!value) throw new Error('wrap the page in <ProgressProvider>');
    return selector(value);
  });
}
