// A past day opened from Results (#201): the same state as today's workout, for the day in the link.
import type { WritableStore } from '../../../lib/store/fs-store';
import { useSettingsStore } from '../../shared/settings';
import { useTrainState } from './useTrainState';

export interface DayViewOptions {
  store: WritableStore;
  revision: number;
  /** The day, as `YYYY-MM-DD`. */
  day: string;
  onChanged: () => void;
}

export type DayMode = 'loading' | 'error' | 'none' | 'workout';

export function useDayViewState({ store, revision, day, onChanged }: DayViewOptions) {
  const train = useTrainState(store, day, onChanged);
  const units = useSettingsStore(s => s.units);
  const mirrored = useSettingsStore(s => s.leftHanded);
  let mode: DayMode = 'workout';
  if (train.error) mode = 'error';
  else if (train.loading) mode = 'loading';
  else if (!train.date) mode = 'none';
  return { mode, day, train, units, mirrored, store, revision, past: true };
}

export type DayViewState = ReturnType<typeof useDayViewState>;
