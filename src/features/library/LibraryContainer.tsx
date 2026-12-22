import { LibraryProvider } from './libraryContext';
import { LibraryScreen } from './LibraryScreen';
import { useLibraryState, type LibraryStateProps } from './useLibraryState';

/** Builds the exercise list's state and hands it to the screen. */
export function LibraryContainer(props: LibraryStateProps) {
  const state = useLibraryState(props);
  return (
    <LibraryProvider value={state}>
      <LibraryScreen />
    </LibraryProvider>
  );
}
