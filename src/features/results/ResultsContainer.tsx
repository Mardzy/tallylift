import { ResultsProvider } from './resultsContext';
import { ResultsScreen } from './ResultsScreen';
import { useResultsState, type ResultsStateProps } from './useResultsState';

/** Builds Results' state and hands it to the screen. */
export function ResultsContainer(props: ResultsStateProps) {
  const state = useResultsState(props);
  return (
    <ResultsProvider value={state}>
      <ResultsScreen />
    </ResultsProvider>
  );
}
