import * as React from 'react';
import { parseInput } from '../../../lib/commands';
import { movePlan } from '../../../lib/commands/plans';
import { formatDate, todayIso } from '../../../lib/dates';
import { StaleLogError, type WritableStore } from '../../../lib/store/fs-store';
import type { Units } from '../../../lib/units';
import { showToast } from '../../toast';
import { strings } from './strings';
import type { SplitInfo } from './useSplitInfoState';
import type { UpcomingPlan } from './upcoming';

interface Options {
  /** Whether the Upcoming plans sheet is showing: closing it forgets a half-done change. */
  open: boolean;
  store: WritableStore;
  info: SplitInfo | null;
  units: Units;
  /** Tell Train a plan moved (the lists are read again). */
  onDone: () => void;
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

/** "Change day" on an upcoming plan: the plan being moved, the new day and the write (#576). */
export function useMovePlanState({ open, store, info, units, onDone }: Options) {
  const [plan, setPlan] = React.useState<UpcomingPlan | null>(null);
  const [date, setDate] = React.useState('');
  const [error, setError] = React.useState<MoveError | null>(null);
  const [busy, setBusy] = React.useState(false);
  // Two taps in one tick both see busy as false: the ref is the guard, busy only disables the button.
  const saving = React.useRef(false);
  // Closed: start over next time. Adjusting state while rendering, not in an effect.
  if (!open && (plan || date || error)) {
    setPlan(null);
    setDate('');
    setError(null);
  }
  const start = (picked: UpcomingPlan) => {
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
      showToast(strings.moveDone({ session: plan.session || strings.movePlanFallback, date: formatDate(date) }));
    } catch (thrown) {
      setError(thrown instanceof StaleLogError ? 'stale' : 'other');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  return { plan, date, error, busy, start, cancel, changeDate, save: () => void save() };
}
