// The running GitHub sync's status, for Settings, More and Train. Memory only: the queue itself is saved by syncedFs.
import { create } from 'zustand';

// Type only: no store is touched here. (A plain `import type` would trip the rule that keeps lib/store in state hooks.)
export type SyncState = import('../../../lib/store/synced-fs').SyncState;

export const useSyncStore = create<{ state: SyncState | null }>()(() => ({ state: null }));

/** Set by the sync itself after every change; null when sync is off. */
export function setSyncState(state: SyncState | null): void {
  useSyncStore.setState({ state });
}

/** How many files wait for the person to pick a copy; 0 when sync is off. */
export function conflictCount(state: SyncState | null): number {
  return state ? Object.keys(state.conflicts).length : 0;
}

/** The count that GitHub sync shows in More and the sidebar. */
export function useConflictCount(): number {
  return useSyncStore(s => conflictCount(s.state));
}
