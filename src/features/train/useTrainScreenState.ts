// What Train's today screen shows (#199): the active workout, or, when there is none, the split's next session or
// the no-split state. Reads and the Up next proposal live here; the components only render.
import * as React from 'react';
import { isComplete, planNext } from '../../../lib/active';
import { todayIso } from '../../../lib/dates';
import type { WritableStore } from '../../../lib/store/fs-store';
import { useSettingsStore } from '../../shared/settings';
import { breakpointLarge, phoneLandscape, useMediaQuery } from '../../ui';
import { useSessionSwapState } from './useSessionSwapState';
import { useSplitActionsState } from './useSplitActionsState';
import { useSplitInfoState } from './useSplitInfoState';
import { useTrainState } from './useTrainState';
import { weekDays } from './weekDays';

export type TrainSheet = 'week' | 'session' | 'save';
export type TrainMode = 'loading' | 'error' | 'upnext' | 'nosplit' | 'workout';

export interface TrainScreenOptions {
  store: WritableStore;
  revision: number;
  onChanged: () => void;
}

export function useTrainScreenState({ store, revision, onChanged }: TrainScreenOptions) {
  const train = useTrainState(store, undefined, onChanged);
  const split = useSplitInfoState(store, revision);
  const units = useSettingsStore(s => s.units);
  const mirrored = useSettingsStore(s => s.leftHanded);
  // From 1024 px the exercises sit beside the open one; in phone landscape the title bar shrinks and the entry sits beside the sets.
  const wide = useMediaQuery(`(min-width: ${breakpointLarge})`);
  const compact = useMediaQuery(phoneLandscape);
  // Nothing active (the newest day is finished and older than today): offer the split's next session. It is only
  // written when tapped (UpNext), so opening the app never leaves a planned day behind.
  const [proposal, setProposal] = React.useState<{ date: string; text: string } | null>(null);
  React.useEffect(() => {
    let on = true;
    void (async () => {
      const athlete = await store.defaultAthlete();
      const next = planNext(await store.readLogs(athlete), await store.readProgramMd(athlete), todayIso());
      if (on) setProposal(next);
    })().catch(() => {
      /* the screen reports read errors */
    });
    return () => {
      on = false;
    };
  }, [store, revision]);

  const reset = () => {
    setProposal(null);
    onChanged();
  };
  const [sheet, setSheet] = React.useState<TrainSheet | null>(null);
  const closeSheet = React.useCallback(() => setSheet(null), []);
  const onSheetChange = React.useCallback((open: boolean) => setSheet(s => (open ? s : null)), []);
  const openWeek = React.useCallback(() => setSheet('week'), []);
  const openSession = React.useCallback(() => setSheet('session'), []);
  const openSave = React.useCallback(() => setSheet('save'), []);
  const swap = useSessionSwapState({
    store,
    info: split,
    date: proposal?.date ?? todayIso(),
    onClose: closeSheet,
    onDone: reset,
  });
  const actions = useSplitActionsState({ store, split, proposal, reset });
  const week = weekDays(todayIso(), Object.keys(split?.logs ?? {}));
  const newestDay = split ? Object.keys(split.logs).sort().at(-1) : undefined;
  const splitOff = !!split?.program && split.program.status !== 'active' && split.program.sessions.length > 0;
  const finishedSplit = splitOff && !!newestDay && isComplete(split?.logs[newestDay]) && train.date === newestDay;

  let mode: TrainMode = 'workout';
  if (train.error) mode = 'error';
  else if (train.loading) mode = 'loading';
  else if (proposal && split) mode = 'upnext';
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
    revision,
    onChanged,
    sheet,
    closeSheet,
    onSheetChange,
    openWeek,
    openSession,
    openSave,
    swap,
    actions,
    week,
  };
}

export type TrainScreenState = ReturnType<typeof useTrainScreenState>;
