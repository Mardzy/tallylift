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
  const [start, setStart] = React.useState<string | null>(null);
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
  const first = picked ?? (program && info ? weeksFirst(program, info.logs, todayIso()) : '');
  const layout =
    start && program && info ? planWeeks(program, info.logs, { weekdays, weeks, start, first })?.plans : undefined;

  const open = React.useCallback((date: string) => {
    setStart(date);
    setPicked(null);
  }, []);
  const close = React.useCallback(() => setStart(null), []);
  const toggle = React.useCallback(
    (day: number) => setWeekdays(days => (days.includes(day) ? days.filter(d => d !== day) : [...days, day])),
    [],
  );

  const undoer = (athlete: string, written: WrittenPlan[]) => async () => {
    try {
      const { removed, left } = await undoPlanWeeks(store, { athlete, units, today: todayIso() }, written);
      await onDone();
      showToast(strings.weeksUndone({ removed: removed.length, left: left.length }));
    } catch {
      await onDone();
      showToast(strings.weeksErrors.undo);
    }
  };
  /** Close, say what happened and offer to take back whatever got written. */
  const finish = (athlete: string, written: WrittenPlan[], message: string) => {
    close();
    showToast(message, written.length ? { label: strings.undo, run: undoer(athlete, written) } : undefined);
  };
  const save = async () => {
    if (!info || !start || !layout?.length || saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      const ctx = { athlete: info.athlete, units, today: todayIso() };
      const input = { weekdays, weeks, start, session: first };
      const { outcome, written } = await planWeeksWithUndo(store, ctx, input);
      finish(info.athlete, written, outcome.ok ? strings.weeksDone(written.length) : strings.weeksErrors.stopped);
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
