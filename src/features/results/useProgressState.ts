// Records and weekly volume (#970): both pages are built from the logs and the exercise list. The components only render.
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { personalRecords, weeklyVolume } from '../../../lib/progress';
import type { WritableStore } from '../../../lib/store/fs-store';
import { useSettingsStore } from '../../shared/settings';

export type ProgressView = 'records' | 'volume';

export interface ProgressStateProps {
  store: WritableStore;
  view: ProgressView;
}

/** Weeks drawn at first, and added by each Show earlier weeks. */
export const WEEKS_PER_PAGE = 4;

export function useProgressState({ store, view }: ProgressStateProps) {
  // Starts with `data`, so a write to a log or to the exercise list refetches it.
  const query = useQuery({
    queryKey: ['data', 'progress'],
    queryFn: async () => {
      const athlete = await store.defaultAthlete();
      const [logs, names] = await Promise.all([store.readLogs(athlete), store.readExerciseNames()]);
      return { logs, names };
    },
  });
  const units = useSettingsStore(s => s.units);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const data = query.data;
  const records = React.useMemo(() => (data ? personalRecords(data.logs, data.names) : []), [data]);
  const allWeeks = React.useMemo(() => (data ? weeklyVolume(data.logs, data.names) : []), [data]);
  const [shown, setShown] = React.useState(WEEKS_PER_PAGE);
  const showEarlier = React.useCallback(() => setShown(n => n + WEEKS_PER_PAGE), []);
  const weeks = React.useMemo(() => allWeeks.slice(0, shown), [allWeeks, shown]);
  return {
    view,
    units,
    mirrored,
    loading: query.isLoading,
    error: query.error ? query.error.message : null,
    empty: data !== undefined && allWeeks.length === 0,
    records,
    weeks,
    weekTotal: allWeeks.length,
    hasEarlier: weeks.length < allWeeks.length,
    showEarlier,
  };
}

export type ProgressState = ReturnType<typeof useProgressState>;
