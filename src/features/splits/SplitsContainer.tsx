import { SplitsProvider } from './SplitsContext';
import { SplitsScreen } from './SplitsScreen';
import type { SplitsOptions } from './useSplitsState';

/** The Splits list with its state: what the route renders. */
export function SplitsContainer(options: SplitsOptions) {
  return (
    <SplitsProvider {...options}>
      <SplitsScreen />
    </SplitsProvider>
  );
}
