import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { LibraryState } from './useLibraryState';

const LibraryContext = createContext<LibraryState | undefined>(undefined);

export const LibraryProvider = LibraryContext.Provider;

/** One slice of the exercise list's state. Throws outside its provider: that is a bug. */
export function useLibraryContext<T>(selector: (value: LibraryState) => T): T {
  return useContextSelector(LibraryContext, value => {
    if (!value) throw new Error('wrap the screen in <LibraryProvider>');
    return selector(value);
  });
}
