import { ProgressProvider } from './progressContext';
import { ProgressScreen } from './ProgressScreen';
import { useProgressState, type ProgressStateProps } from './useProgressState';

/** Builds the state of Records or Weekly sets and hands it to the page. */
export function ProgressContainer(props: ProgressStateProps) {
  const state = useProgressState(props);
  return (
    <ProgressProvider value={state}>
      <ProgressScreen />
    </ProgressProvider>
  );
}
