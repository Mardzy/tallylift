import * as React from 'react';
import { nextUp } from '../../../lib/active';
import { parseInput } from '../../../lib/commands';
import { planSession, planSessionWithUndo } from '../../../lib/commands/plans';
import { formatDate, todayIso } from '../../../lib/dates';
import { hasExercises } from '../../../lib/plans';
import type { PlannedDay, WritableStore } from '../../../lib/store/fs-store';
import type { Units } from '../../../lib/units';
import { showToast } from '../../toast';
import { strings } from './strings';
import type { SplitInfo } from './useSplitInfoState';

interface Options {
  store: WritableStore;
  info: SplitInfo | null;
  units: Units;
  /** Tell the screens a plan came or went; settles once the lists are read again. */
  onDone: () => unknown;
}

type PlanError = keyof typeof strings.planErrors;

/** The failure code of the plan command as the message the toast shows. */
function errorOf(code: string, reason?: string): PlanError {
  if (reason === 'past') return 'past';
  if (code === 'already_exists') return 'taken';
  if (code === 'not_found') return 'noSession';
  return 'other';
}

/** Planning a day in one tap: the sessions that can be planned, which is next, and the write with Undo (#875). */
export function usePlanSessionState({ store, info, units, onDone }: Options) {
  // Only an active split, and only sessions with exercises: the command refuses the rest.
  const program = info?.program?.status === 'active' ? info.program : null;
  const sessions = React.useMemo(
    () => [...new Set((program?.sessions ?? []).filter(hasExercises).map(s => s.name))],
    [program],
  );
  const next = program && info ? nextUp(program, info.logs)?.name : undefined;
  // Two taps in one tick both run the write: the ref is the guard.
  const saving = React.useRef(false);

  const undoer = (athlete: string, date: string, planned: PlannedDay, label: { session: string; date: string }) => {
    return async () => {
      try {
        const back = await store.revertPlan(athlete, date, planned);
        onDone();
        showToast(back ? strings.planUndone(label) : strings.planErrors.undo);
      } catch {
        showToast(strings.planErrors.undo);
      }
    };
  };
  const plan = async (date: string, session: string) => {
    if (!info || saving.current) return;
    const parsed = parseInput(planSession, { date, session });
    if (!parsed.ok) return showToast(strings.planErrors.other);
    saving.current = true;
    try {
      const ctx = { athlete: info.athlete, units, today: todayIso() };
      const { outcome, planned } = await planSessionWithUndo(store, ctx, parsed.input);
      if (!outcome.ok) return showToast(strings.planErrors[errorOf(outcome.code, outcome.detail?.reason)]);
      const label = { session, date: formatDate(date) };
      showToast(
        strings.planDone(label),
        planned ? { label: strings.undo, run: undoer(info.athlete, date, planned, label) } : undefined,
      );
      // Still guarded: the Plan rows stay up until the plan is read, and a second tap must not replace the Undo.
      await onDone();
    } catch {
      showToast(strings.planErrors.other);
    } finally {
      saving.current = false;
    }
  };
  return {
    sessions,
    none: info !== null && !sessions.length,
    next,
    plan: (date: string, session: string) => void plan(date, session),
  };
}
