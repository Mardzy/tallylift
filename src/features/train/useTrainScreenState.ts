// What Train's today screen shows (#199): the active workout, or, when there is none, the split's next session or
// the no-split state. Reads and the Up next proposal live here; the components only render.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { isComplete, planNext } from '../../../lib/active';
import { todayIso } from '../../../lib/dates';
import type { WritableStore } from '../../../lib/store/fs-store';
import { dataKeys } from '../../data/hooks';
import { useSettingsStore } from '../../shared/settings';
import { useToday } from '../../shared/useToday';
import { breakpointLarge, phoneLandscape, useMediaQuery } from '../../ui';
import { upcomingList } from './upcoming';
import { useBumpMissedState } from './useBumpMissedState';
import { useSessionSwapState } from './useSessionSwapState';
import { useSplitActionsState } from './useSplitActionsState';
import { useSplitInfoState } from './useSplitInfoState';
import { useTrainState } from './useTrainState';
import { datesUpTo, weekDays } from './weekDays';

export type TrainSheet = 'week' | 'session' | 'save' | 'plan' | 'upcoming';
export type TrainMode = 'loading' | 'error' | 'upnext' | 'nosplit' | 'workout';

export interface TrainScreenOptions {
  store: WritableStore;
}

export function useTrainScreenState({ store }: TrainScreenOptions) {
  const client = useQueryClient();
  useBumpMissedState(store);
  const train = useTrainState(store);
  const split = useSplitInfoState(store);
  const units = useSettingsStore(s => s.units);
  const mirrored = useSettingsStore(s => s.leftHanded);
  // From 1024 px the exercises sit beside the open one; in phone landscape the title bar shrinks and the entry sits beside the sets.
  const wide = useMediaQuery(`(min-width: ${breakpointLarge})`);
  const compact = useMediaQuery(phoneLandscape);
  // Nothing active (the newest day is finished and older than today): offer the split's next session. It is only
  // written when tapped (UpNext), so opening the app never leaves a planned day behind.
  const { data: proposal = null } = useQuery({
    queryKey: dataKeys.proposal(),
    queryFn: async () => {
      const athlete = await store.defaultAthlete();
      return planNext(await store.readLogs(athlete), await store.readProgramMd(athlete), todayIso());
    },
  });

  // Hide the proposal at once, then read it again in case the refetch from the write landed first. It is only
  // recomputed on a write, a sync or a window focus, not on every mount.
  const reset = () => {
    client.setQueryData(dataKeys.proposal(), null);
    void client.invalidateQueries({ queryKey: dataKeys.proposal() });
  };
  const [sheet, setSheet] = React.useState<TrainSheet | null>(null);
  const closeSheet = React.useCallback(() => setSheet(null), []);
  const onSheetChange = React.useCallback((open: boolean) => setSheet(s => (open ? s : null)), []);
  const openWeek = React.useCallback(() => setSheet('week'), []);
  const openSession = React.useCallback(() => setSheet('session'), []);
  const openSave = React.useCallback(() => setSheet('save'), []);
  const openPlan = React.useCallback(() => setSheet('plan'), []);
  const openUpcoming = React.useCallback(() => setSheet('upcoming'), []);
  const swap = useSessionSwapState({
    store,
    info: split,
    date: proposal?.date ?? todayIso(),
    onClose: closeSheet,
    onDone: reset,
  });
  const actions = useSplitActionsState({ store, split, proposal, reset });
  const today = useToday();
  const upcoming = React.useMemo(() => upcomingList(split?.logs, today), [split?.logs, today]);
  const week = weekDays(today, datesUpTo(split?.logs ?? {}, today));
  // The newest day up to today: a plan ahead is not the day the screen is on.
  const newestDay = split ? datesUpTo(split.logs, today).sort().at(-1) : undefined;
  const splitOff = !!split?.program && split.program.status !== 'active' && split.program.sessions.length > 0;
  const finishedSplit = splitOff && !!newestDay && isComplete(split?.logs[newestDay]) && train.date === newestDay;

  // The last set of the last exercise finished the day: stay on it ("Session complete") rather than jump to the
  // proposal for the next one. Only a day seen unfinished on this screen counts, so opening a finished day still
  // offers Up next. Adjusting state while rendering, not in an effect.
  const [unfinished, setUnfinished] = React.useState<string | null>(null);
  const allDone = train.rows.length > 0 && train.rows.every(r => train.isRowDone(r));
  if (train.date && train.rows.length > 0 && !allDone && unfinished !== train.date) setUnfinished(train.date);
  const justFinished = allDone && !!train.date && unfinished === train.date;

  let mode: TrainMode = 'workout';
  if (train.error) mode = 'error';
  else if (train.loading) mode = 'loading';
  else if (proposal && split && !justFinished) mode = 'upnext';
  else if (!train.date || finishedSplit) mode = 'nosplit';
  return {
    mode,
    train,
    split,
    proposal,
    units,
    mirrored,
    wide,
    compact,
    reset,
    store,
    sheet,
    closeSheet,
    onSheetChange,
    openWeek,
    openSession,
    openSave,
    openPlan,
    openUpcoming,
    upcoming,
    swap,
    actions,
    week,
  };
}

export type TrainScreenState = ReturnType<typeof useTrainScreenState>;
