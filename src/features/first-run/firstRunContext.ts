import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { FirstRunScreenState } from './useFirstRunScreenState';

const FirstRunContext = createContext<FirstRunScreenState | undefined>(undefined);

export const FirstRunProvider = FirstRunContext.Provider;

/** One slice of the welcome screens' state. Throws outside its provider: that is a bug. */
export function useFirstRunContext<T>(selector: (value: FirstRunScreenState) => T): T {
  return useContextSelector(FirstRunContext, value => {
    if (!value) throw new Error('wrap the screens in <FirstRunProvider>');
    return selector(value);
  });
}
