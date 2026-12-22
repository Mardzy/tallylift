import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { ShellState } from './useShellState';

const ShellContext = createContext<ShellState | undefined>(undefined);

/** Gives `useShellContext` its value: see ShellContainer. */
export const ShellContextProvider = ShellContext.Provider;

/** One slice of the shell's state. Throws outside the shell: that is a bug. */
export function useShellContext<T>(selector: (value: ShellState) => T): T {
  return useContextSelector(ShellContext, value => {
    if (!value) {
      throw new Error('render this inside <ShellContainer>');
    }
    return selector(value);
  });
}
