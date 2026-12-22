import { SyncProvider } from './SyncContext';
import { SyncScreen } from './SyncScreen';
import type { SyncOptions } from './useSyncState';

/** The sync screen with its state: what the route renders. */
export function SyncContainer(options: SyncOptions) {
  return (
    <SyncProvider {...options}>
      <SyncScreen />
    </SyncProvider>
  );
}
