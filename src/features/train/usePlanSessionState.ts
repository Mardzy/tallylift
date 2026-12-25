import * as React from 'react';
import { nextUp } from '../../../lib/active';
import { parseInput } from '../../../lib/commands';
import { planSession } from '../../../lib/commands/plans';
import { formatDate, todayIso } from '../../../lib/dates';
import { StaleLogError, type WritableStore } from '../../../lib/store/fs-store';
import type { Units } from '../../../lib/units';
import { showToast } from '../../toast';
import { strings } from './strings';
import type { SplitInfo } from './useSplitInfoState';

interface Options {
  /** Whether the sheet is showing: closing it (plan done, Cancel, Back) forgets the day, session and error. */
  open: boolean;
  store: WritableStore;
  info: SplitInfo | null;
  units: Units;
  onClose: () => void;
  onDone: () => void;
}

type PlanError = keyof typeof strings.planErrors;

/** The failure code of the plan command as the message the sheet shows. */
function errorOf(code: string, reason?: string): PlanError {
  if (reason === 'past') return 'past';
  if (code === 'already_exists') return 'taken';
  if (code === 'not_found') return 'noSession';
  if (code === 'stale') return 'stale';
  return 'other';
}

/** "Plan a session": the sessions that can be planned, the chosen day and session, and the write (#575). */
export function usePlanSessionState({ open, store, info, units, onClose, onDone }: Options) {
  const program = info?.program ?? null;
  // Only sessions with exercises: the command refuses an empty one.
  const sessions = React.useMemo(
    () => (program?.sessions ?? []).filter(s => s.sections.some(x => x.slots.length)).map(s => s.name),
    [program],
  );
  const due = program && info ? nextUp(program, info.logs)?.name : undefined;
  const [date, setDate] = React.useState('');
  const [picked, setPicked] = React.useState<string | null>(null);
  const [error, setError] = React.useState<PlanError | null>(null);
  const [busy, setBusy] = React.useState(false);
  // Two taps in one tick both see busy as false: the ref is the guard, busy only disables the button.
  const saving = React.useRef(false);
  // Closed: start over next time. Adjusting state while rendering, not in an effect.
  if (!open && (date || picked || error)) {
    setDate('');
    setPicked(null);
    setError(null);
  }
  const session =
    picked && sessions.includes(picked) ? picked : due && sessions.includes(due) ? due : (sessions[0] ?? '');
  const changeDate = (value: string) => {
    setDate(value);
    setError(null);
  };
  const changeSession = (value: string) => {
    setPicked(value);
    setError(null);
  };
  const save = async () => {
    if (!info || saving.current) return;
    if (!date) return setError('dateMissing');
    const parsed = parseInput(planSession, { date, session });
    if (!parsed.ok) return setError('other');
    saving.current = true;
    setBusy(true);
    try {
      const result = await planSession.run(store, { athlete: info.athlete, units, today: todayIso() }, parsed.input);
      if (!result.ok) return setError(errorOf(result.code, result.detail?.reason));
      onClose();
      onDone();
      showToast(strings.planDone({ session, date: formatDate(date) }));
    } catch (thrown) {
      // A day file changed under us is the command runner's `stale`; anything else is just "couldn't".
      setError(thrown instanceof StaleLogError ? 'stale' : 'other');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  return { sessions, session, date, error, busy, changeDate, changeSession, save: () => void save() };
}
