import * as React from 'react';
import { parseInput } from '../../../lib/commands';
import { changePlanSession, changePlanWithUndo } from '../../../lib/commands/plans';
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
  /** Tell Train a plan changed (the lists are read again). */
  onDone: () => void;
}

export type SessionError = keyof typeof strings.sessionErrors | 'same';

/** The failure code of the command as the message the form shows. */
function errorOf(code: string, reason?: string): SessionError {
  if (reason === 'has_sets' || reason === 'has_other') return 'started';
  if (code === 'not_found') return 'gone';
  if (code === 'stale') return 'stale';
  return 'other';
}

/** "Change session" on a planned day: the plan, the session picked and the write, with Undo (#659). */
export function useChangeSessionState({ store, info, units, onDone }: Options) {
  const [plan, setPlan] = React.useState<DayPlan | null>(null);
  const [picked, setPicked] = React.useState<string | null>(null);
  const [error, setError] = React.useState<SessionError | null>(null);
  const [busy, setBusy] = React.useState(false);
  // Two taps in one tick both see busy as false: the ref is the guard, busy only disables the button.
  const saving = React.useRef(false);
  // Only sessions with exercises: the command refuses an empty one.
  const sessions = React.useMemo(
    () => (info?.program?.sessions ?? []).filter(s => s.sections.some(x => x.slots.length)).map(s => s.name),
    [info],
  );
  const session = picked ?? plan?.session ?? '';
  const start = (chosen: DayPlan) => {
    setPlan(chosen);
    setPicked(null);
    setError(null);
  };
  const cancel = () => {
    setPlan(null);
    setPicked(null);
    setError(null);
  };
  const choose = (name: string) => {
    setPicked(name);
    setError(null);
  };
  /** The change itself; `previous` is the day's text before it, for the exact Undo. */
  const apply = async (date: string, name: string, expected: string) => {
    if (!info) return { failed: 'other' as const, previous: null };
    const parsed = parseInput(changePlanSession, { date, session: name, ...(expected ? { expected } : {}) });
    if (!parsed.ok) return { failed: 'other' as const, previous: null };
    const ctx = { athlete: info.athlete, units, today: todayIso() };
    const { outcome, previous } = await changePlanWithUndo(store, ctx, parsed.input);
    return { failed: outcome.ok ? null : errorOf(outcome.code, outcome.detail?.reason), previous };
  };
  const save = async () => {
    if (!info || !plan || saving.current) return;
    if (session === plan.session) return setError('same');
    saving.current = true;
    setBusy(true);
    try {
      const { failed, previous } = await apply(plan.date, session, plan.session);
      if (failed) return setError(failed);
      const before = plan.session;
      const label = { session, date: formatDate(plan.date) };
      setPlan(null);
      setPicked(null);
      onDone();
      const undo = async () => {
        try {
          // Writes back the plan exactly as it was, and only if the day still has the session this change wrote.
          const back = await store.changePlan(info.athlete, plan.date, previous ?? '', session);
          onDone();
          const failure = back.change === 'stale' ? strings.sessionErrors.undoStale : strings.sessionErrors.undo;
          showToast(back.change === 'done' ? strings.sessionUndone({ ...label, session: before }) : failure);
        } catch {
          showToast(strings.sessionErrors.undo);
        }
      };
      showToast(strings.sessionDone(label), before && previous ? { label: strings.undo, run: undo } : undefined);
    } catch (thrown) {
      setError(thrown instanceof StaleLogError ? 'stale' : 'other');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  return { plan, sessions, session, error, busy, start, cancel, choose, save: () => void save() };
}
