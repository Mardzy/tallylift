import * as React from 'react';
import { nextUp } from '../../../lib/active';
import { parseInput } from '../../../lib/commands';
import { planSession } from '../../../lib/commands/plans';
import { isoToDmy, todayIso } from '../../../lib/dates';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { Units } from '../../../lib/units';
import { showToast } from '../../toast';
import { strings } from './strings';
import type { SplitInfo } from './useSplitInfoState';

interface Options {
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
export function usePlanSessionState({ store, info, units, onClose, onDone }: Options) {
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
    if (!info || busy) return;
    if (!date) return setError('dateMissing');
    const parsed = parseInput(planSession, { date, session });
    if (!parsed.ok) return setError('other');
    setBusy(true);
    try {
      const result = await planSession.run(store, { athlete: info.athlete, units, today: todayIso() }, parsed.input);
      if (!result.ok) return setError(errorOf(result.code, result.detail?.reason));
      onClose();
      onDone();
      showToast(strings.planDone({ session, date: isoToDmy(date) }));
    } finally {
      setBusy(false);
    }
  };
  return { sessions, session, date, error, busy, changeDate, changeSession, save: () => void save() };
}
