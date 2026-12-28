// A past day opened from Results (#201): the same state as today's workout, for the day in the link.
import { useEventCallback } from '@fluentui/react-components';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { StaleActivityError, type Activity } from '../../../lib/cardio';
import type { WritableStore } from '../../../lib/store/fs-store';
import { useSettingsStore } from '../../shared/settings';
import { showToast } from '../../toast';
import { strings } from './strings';
import { useTrainState } from './useTrainState';

export interface DayViewOptions {
  store: WritableStore;
  /** The day, as `YYYY-MM-DD`. */
  day: string;
}

/** `activities`: a day with activities and no workout (a cardio-only day). */
export type DayMode = 'loading' | 'error' | 'none' | 'workout' | 'activities';

export function useDayViewState({ store, day }: DayViewOptions) {
  const train = useTrainState(store, day);
  const units = useSettingsStore(s => s.units);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const warmups = useSettingsStore(s => s.warmups);
  // The day's `## Cardio` lines. Starts with `data`, so a save or a delete reads them again.
  const found = useQuery({
    queryKey: ['data', 'dayActivities', day],
    queryFn: async (): Promise<Activity[]> =>
      (await store.readLogs(await store.defaultAthlete()))[day]?.activities ?? [],
  });
  const activities = found.data ?? [];
  const client = useQueryClient();
  const [activityError, setActivityError] = React.useState<string | null>(null);
  const deleting = React.useRef(false);
  const restoring = React.useRef(false);
  const read = (e: unknown) => (e instanceof Error ? e.message : String(e));
  const refresh = () => client.invalidateQueries({ queryKey: ['data'] });
  // Delete the Nth activity, as the page showed it (a changed file refuses, nothing is written). The toast's Undo writes the
  // removed line back (zone, distance and time kept), at the end.
  const onDeleteActivity = useEventCallback(async (index: number) => {
    const shown = activities[index];
    if (!shown || deleting.current) return;
    deleting.current = true;
    setActivityError(null);
    try {
      const athlete = await store.defaultAthlete();
      const { removed } = await store.removeActivity(athlete, day, index, shown);
      await refresh();
      const takeBack = async () => {
        if (restoring.current) return;
        restoring.current = true;
        setActivityError(null);
        try {
          await store.appendActivity(athlete, day, removed);
          await refresh();
        } catch (e) {
          // The page may be gone by now, so the toast says it too.
          const failed = strings.dayActivityNotRestored(read(e));
          setActivityError(failed);
          showToast(failed);
        } finally {
          restoring.current = false;
        }
      };
      showToast(strings.dayActivityDeleted(shown.name), { label: strings.undo, run: takeBack });
    } catch (e) {
      if (e instanceof StaleActivityError) {
        setActivityError(strings.dayActivityChanged);
        await refresh().catch(() => undefined); // the day as it is now
      } else setActivityError(strings.dayActivityNotDeleted(read(e)));
    } finally {
      deleting.current = false;
    }
  });
  let mode: DayMode = 'workout';
  if (train.error ?? (found.data ? null : found.error)) mode = 'error';
  else if (train.loading || found.isLoading) mode = 'loading';
  else if (!train.date) mode = activities.length ? 'activities' : 'none';
  return { mode, day, train, activities, activityError, onDeleteActivity, units, mirrored, warmups, store, past: true };
}

export type DayViewState = ReturnType<typeof useDayViewState>;
