import * as React from 'react';
import { parseInput } from '../../../lib/commands';
import { movePlan } from '../../../lib/commands/plans';
import { formatDate, todayIso } from '../../../lib/dates';
import { StaleLogError, type WritableStore } from '../../../lib/store/fs-store';
import type { Units } from '../../../lib/units';
import { showToast } from '../../toast';
import { strings } from './strings';
import type { SplitInfo } from './useSplitInfoState';
import type { DayPlan } from './dayDetail';

interface Options {
  store: WritableStore;
  info: SplitInfo | null;
  units: Units;
  /** Tell Train a plan moved (the lists are read again). */
  onDone: () => void;
  /** The day the plan is on now, after a move or its Undo. */
  onMoved: (date: string) => void;
}

export type MoveError = keyof typeof strings.moveErrors;

/** The failure code of the move command as the message the form shows. */
function errorOf(code: string, reason?: string): MoveError {
  if (reason === 'past') return 'past';
  if (reason === 'taken') return 'taken';
  if (reason === 'has_sets' || reason === 'has_other') return 'started';
  if (code === 'not_found') return 'gone';
  if (code === 'stale') return 'stale';
  return 'other';
}

/** "Change day" on a planned day: the plan being moved, the new day and the write, with Undo (#576, #875). */
export function useMovePlanState({ store, info, units, onDone, onMoved }: Options) {
  const [plan, setPlan] = React.useState<DayPlan | null>(null);
  const [date, setDate] = React.useState('');
  const [error, setError] = React.useState<MoveError | null>(null);
  const [busy, setBusy] = React.useState(false);
  // Two taps in one tick both see busy as false: the ref is the guard, busy only disables the button.
  const saving = React.useRef(false);
  const start = (picked: DayPlan) => {
    setPlan(picked);
    setDate('');
    setError(null);
  };
  const cancel = () => {
    setPlan(null);
    setError(null);
  };
  const changeDate = (value: string) => {
    setDate(value);
    setError(null);
  };
  /** Put the plan back on its old day; refused like any move once that day has something or the plan has sets. */
  const undoer = (athlete: string, from: string, to: string, label: { session: string; date: string }) => {
    return async () => {
      try {
        const ctx = { athlete, units, today: todayIso() };
        const back = await movePlan.run(store, ctx, { from: to, to: from });
        onDone();
        if (back.ok) onMoved(from);
        showToast(back.ok ? strings.moveUndone(label) : strings.moveErrors.undo);
      } catch {
        showToast(strings.moveErrors.undo);
      }
    };
  };
  const save = async () => {
    if (!info || !plan || saving.current) return;
    if (!date) return setError('dateMissing');
    if (date === plan.date) return setError('sameDay');
    const parsed = parseInput(movePlan, { from: plan.date, to: date });
    if (!parsed.ok) return setError('other');
    saving.current = true;
    setBusy(true);
    try {
      const ctx = { athlete: info.athlete, units, today: todayIso() };
      const result = await movePlan.run(store, ctx, parsed.input);
      if (!result.ok) return setError(errorOf(result.code, result.detail?.reason));
      setPlan(null);
      setDate('');
      onDone();
      onMoved(date);
      const session = plan.session || strings.movePlanFallback;
      const run = undoer(info.athlete, plan.date, date, { session, date: formatDate(plan.date) });
      showToast(strings.moveDone({ session, date: formatDate(date) }), { label: strings.undo, run });
    } catch (thrown) {
      setError(thrown instanceof StaleLogError ? 'stale' : 'other');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  return { plan, date, error, busy, start, cancel, changeDate, save: () => void save() };
}
