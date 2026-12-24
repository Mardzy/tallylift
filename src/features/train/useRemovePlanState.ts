import * as React from 'react';
import { removePlan } from '../../../lib/commands/plans';
import { formatDate, todayIso } from '../../../lib/dates';
import { parseInput } from '../../../lib/commands';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { Units } from '../../../lib/units';
import { showToast } from '../../toast';
import { strings } from './strings';
import type { UpcomingPlan } from './upcoming';
import type { SplitInfo } from './useSplitInfoState';

interface Options {
  store: WritableStore;
  info: SplitInfo | null;
  units: Units;
  /** Close the sheet: its backdrop would sit on the Undo button of the toast. */
  onClose: () => void;
  /** Tell Train a plan went or came back (the lists are read again). */
  onDone: () => void;
}

type RemoveError = keyof typeof strings.removeErrors;

/** The failure code of the remove command as the message the toast shows. */
function errorOf(code: string, reason?: string): RemoveError {
  if (reason === 'has_sets' || reason === 'has_other') return 'started';
  if (code === 'not_found') return 'gone';
  return 'other';
}

/** "Remove" on an upcoming plan, and the Undo that puts the day's file back exactly as it was (#576). */
export function useRemovePlanState({ store, info, units, onClose, onDone }: Options) {
  // Two taps in one tick both run the write: the ref is the guard.
  const working = React.useRef(false);
  const remove = async (plan: UpcomingPlan) => {
    if (!info || working.current) return;
    const parsed = parseInput(removePlan, { date: plan.date });
    if (!parsed.ok) return showToast(strings.removeErrors.other);
    working.current = true;
    const label = { session: plan.session || strings.movePlanFallback, date: formatDate(plan.date) };
    try {
      // Taken before the write: the whole file is what Undo writes back.
      const text = await store.readPlanText(info.athlete, plan.date);
      const result = await removePlan.run(store, { athlete: info.athlete, units, today: todayIso() }, parsed.input);
      if (!result.ok) return showToast(strings.removeErrors[errorOf(result.code, result.detail?.reason)]);
      onClose();
      onDone();
      const undo = async () => {
        try {
          const back = text !== null && (await store.planSession(info.athlete, plan.date, text));
          onDone();
          showToast(back ? strings.removeUndone(label) : strings.removeErrors.undo);
        } catch {
          showToast(strings.removeErrors.undo);
        }
      };
      showToast(strings.removed(label), text === null ? undefined : { label: strings.undo, run: undo });
    } catch {
      showToast(strings.removeErrors.other);
    } finally {
      working.current = false;
    }
  };
  return { remove: (plan: UpcomingPlan) => void remove(plan) };
}
