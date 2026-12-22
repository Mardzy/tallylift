import { ShellContextProvider } from './shellContext';
import { ShellLayout } from './ShellLayout';
import { useShellState } from './useShellState';

/** The app once a data folder is open: reads the route and the width, and gives them to the shell below. */
export function ShellContainer() {
  const state = useShellState();
  return (
    <ShellContextProvider value={state}>
      <ShellLayout />
    </ShellContextProvider>
  );
}
