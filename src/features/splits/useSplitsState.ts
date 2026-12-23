import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { parseProgram } from '../../../lib/program';
import type { WritableStore } from '../../../lib/store/fs-store';
import { useSettingsStore } from '../../shared/settings';
import { savedName, splitsKey, toSaved, type SavedSplit, type SplitsData } from './splitsModel';
import { strings } from './strings';
import { useSplitsActionsState } from './useSplitsActionsState';

export interface SplitsOptions {
  store: WritableStore;
  /** Call after a write, so the screens that read by revision read again. */
  onChanged: () => void;
  /** Where Back goes, or null when the shell shows none. */
  back: string | null;
}

/** What the person is being asked to confirm. */
export type Confirming =
  { kind: 'pause' } | { kind: 'end' } | { kind: 'use'; file: string } | { kind: 'delete'; file: string } | null;

/** The active split, the exercise names and the saved splits of the default athlete, read again when `data` is. */
export function useSplitsQuery(store: WritableStore) {
  return useQuery<SplitsData, Error>({
    queryKey: splitsKey,
    queryFn: async () => {
      const athlete = await store.defaultAthlete();
      const [md, names, files] = await Promise.all([
        store.readProgramMd(athlete),
        store.readExerciseNames(),
        store.listSplits(athlete),
      ]);
      return { athlete, program: parseProgram(md ?? ''), names, saved: toSaved(files) };
    },
  });
}

const nameOf = (saved: readonly SavedSplit[], file: string) => {
  const found = saved.find(s => s.file === file);
  return found ? savedName(found) : file;
};

/** The Splits list: the data, the split's status, the saved splits and the questions before changing them. */
export function useSplitsState({ store, onChanged, back }: SplitsOptions) {
  const query = useSplitsQuery(store);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const [confirming, setConfirming] = React.useState<Confirming>(null);
  const data = query.data;
  const close = React.useCallback(() => setConfirming(null), []);
  const actions = useSplitsActionsState(store, data, onChanged, close);
  const program = data?.program ?? null;
  return {
    status: query.isError ? ('failed' as const) : data ? ('ready' as const) : ('loading' as const),
    loadError: query.error ? strings.loadFailed({ message: query.error.message }) : null,
    program,
    names: data?.names ?? {},
    saved: data?.saved ?? ([] as SavedSplit[]),
    /** The split is paused or ended: Train does not follow it. */
    inactive: program !== null && program.status !== 'active',
    confirming,
    /** The saved split the open question is about, by its name. */
    confirmingName: confirming && 'file' in confirming ? nameOf(data?.saved ?? [], confirming.file) : '',
    mirrored,
    back,
    askPause: React.useCallback(() => setConfirming({ kind: 'pause' }), []),
    askEnd: React.useCallback(() => setConfirming({ kind: 'end' }), []),
    askUse: React.useCallback((file: string) => setConfirming({ kind: 'use', file }), []),
    askDelete: React.useCallback((file: string) => setConfirming({ kind: 'delete', file }), []),
    cancel: close,
    ...actions,
  };
}

export type SplitsState = ReturnType<typeof useSplitsState>;
