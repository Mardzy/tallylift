import * as React from 'react';
import { removePlan } from '../../../lib/commands/plans';
import { formatDate } from '../../../lib/dates';
import { parseInput } from '../../../lib/commands';
import type { PlanChange, WritableStore } from '../../../lib/store/fs-store';
import { showToast } from '../../toast';
import { strings } from './strings';
import type { UpcomingPlan } from './upcoming';
import type { SplitInfo } from './useSplitInfoState';

interface Options {
  store: WritableStore;
  info: SplitInfo | null;
  /** Close the sheet: its backdrop would sit on the Undo button of the toast. */
  onClose: () => void;
  /** Tell Train a plan went or came back (the lists are read again). */
  onDone: () => void;
}

type RemoveError = keyof typeof strings.removeErrors;

/** Why the store refused to take a plan off a day, as the message the toast shows. */
function errorOf(change: Exclude<PlanChange, 'done'>): RemoveError {
  if (change === 'has_sets' || change === 'has_other') return 'started';
  return change === 'no_plan' ? 'gone' : 'other';
}

/** "Remove" on an upcoming plan, and the Undo that puts the day's file back exactly as it was (#576). */
export function useRemovePlanState({ store, info, onClose, onDone }: Options) {
  // Two taps in one tick both run the write: the ref is the guard.
  const working = React.useRef(false);
  const remove = async (plan: UpcomingPlan) => {
    if (!info || working.current) return;
    const parsed = parseInput(removePlan, { date: plan.date });
    if (!parsed.ok) return showToast(strings.removeErrors.other);
    working.current = true;
    const label = { session: plan.session || strings.movePlanFallback, date: formatDate(plan.date) };
    try {
      // One call reads the file and removes the plan under one lock: what Undo writes back is what was removed.
      const { change, restore } = await store.takePlan(info.athlete, plan.date);
      if (change !== 'done') return showToast(strings.removeErrors[errorOf(change)]);
      onClose();
      onDone();
      const undo = async () => {
        try {
          const back = restore !== null && (await store.planSession(info.athlete, plan.date, restore));
          onDone();
          showToast(back ? strings.removeUndone(label) : strings.removeErrors.undo);
        } catch {
          showToast(strings.removeErrors.undo);
        }
      };
      // A day that kept its file (cardio or notes) has nothing to put back: no Undo.
      showToast(strings.removed(label), restore === null ? undefined : { label: strings.undo, run: undo });
    } catch {
      showToast(strings.removeErrors.other);
    } finally {
      working.current = false;
    }
  };
  return { remove: (plan: UpcomingPlan) => void remove(plan) };
}
