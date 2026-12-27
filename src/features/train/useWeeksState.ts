import * as React from 'react';
import { rotationList } from '../../../lib/active';
import { PlanWeeksError, planWeeksWithUndo, undoPlanWeeks, type WrittenPlan } from '../../../lib/commands/plans';
import { todayIso } from '../../../lib/dates';
import { hasExercises, planWeeks, weeksFirst } from '../../../lib/plans';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { Units } from '../../../lib/units';
import { showToast } from '../../toast';
import { strings } from './strings';
import type { SplitInfo } from './useSplitInfoState';

interface Options {
  store: WritableStore;
  info: SplitInfo | null;
  units: Units;
  /** Tell the screens plans came or went (the lists are read again). */
  onDone: () => unknown;
}

/** Monday, Wednesday, Friday, as ISO weekdays. */
const DEFAULT_DAYS = [1, 3, 5];

/** "Plan several weeks": what was picked, what it would add, and the write with one Undo (#877). */
export function useWeeksState({ store, info, units, onDone }: Options) {
  // `start` outlives `shown`, so the sheet keeps what it says while it closes.
  const [start, setStart] = React.useState<string | null>(null);
  const [shown, setShown] = React.useState(false);
  const [weekdays, setWeekdays] = React.useState<number[]>(DEFAULT_DAYS);
  const [weeks, setWeeks] = React.useState<2 | 4>(4);
  const [picked, setPicked] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  // Two taps in one tick both run the write: the ref is the guard, busy only disables the button.
  const saving = React.useRef(false);
  const program = info?.program?.status === 'active' ? info.program : null;
  const sessions = React.useMemo(
    () => [...new Set((program ? rotationList(program) : []).filter(hasExercises).map(s => s.name))],
    [program],
  );
  const suggested = program && info ? weeksFirst(program, info.logs, todayIso()) : null;
  const first = picked ?? suggested?.session ?? '';
  const at = picked === null ? suggested?.at : undefined;
  // A sheet left open past midnight starts from today.
  const from = start && start < todayIso() ? todayIso() : start;
  const request = from ? { weekdays, weeks, start: from, first, at } : null;
  const layout = request && program && info ? planWeeks(program, info.logs, request)?.plans : undefined;

  const open = React.useCallback((date: string) => {
    setStart(date);
    setShown(true);
    setPicked(null);
  }, []);
  // Nothing closes the sheet under a write: its result would then close a sheet opened since.
  const close = React.useCallback(() => {
    if (!saving.current) setShown(false);
  }, []);
  const toggle = React.useCallback(
    (day: number) => setWeekdays(days => (days.includes(day) ? days.filter(d => d !== day) : [...days, day])),
    [],
  );

  const undoer = (athlete: string, written: WrittenPlan[]) => async () => {
    const ctx = { athlete, units, today: todayIso() };
    const { removed, left, failed } = await undoPlanWeeks(store, ctx, written);
    await onDone();
    if (failed.length) offerUndo(athlete, failed, strings.weeksErrors.undo({ count: failed.length }));
    else showToast(strings.weeksUndone({ removed: removed.length, left: left.length }));
  };
  const offerUndo = (athlete: string, written: WrittenPlan[], message: string) =>
    showToast(message, written.length ? { label: strings.undo, run: undoer(athlete, written) } : undefined);
  /** Close, say what happened and offer to take back whatever got written. */
  const finish = (athlete: string, written: WrittenPlan[], message: string) => {
    setShown(false);
    offerUndo(athlete, written, message);
  };
  const save = async () => {
    if (!info || !request || !layout?.length || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      const ctx = { athlete: info.athlete, units, today: todayIso() };
      const input = { weekdays, weeks, start: request.start, session: first, at, expected: layout };
      const { outcome, written } = await planWeeksWithUndo(store, ctx, input);
      // Refused as stale: nothing was written, so the sheet stays and shows the days as they are now.
      if (!outcome.ok && outcome.code === 'stale') showToast(strings.weeksErrors.changed);
      else finish(info.athlete, written, outcome.ok ? strings.weeksDone(written.length) : strings.weeksErrors.stopped);
    } catch (thrown) {
      finish(info.athlete, thrown instanceof PlanWeeksError ? thrown.written : [], strings.weeksErrors.stopped);
    } finally {
      await onDone();
      saving.current = false;
      setBusy(false);
    }
  };
  return {
    start,
    shown,
    weekdays,
    weeks,
    first,
    sessions,
    plans: layout ?? [],
    busy,
    open,
    close,
    toggle,
    setWeeks,
    setFirst: setPicked,
    save: () => void save(),
  };
}

export type WeeksState = ReturnType<typeof useWeeksState>;
