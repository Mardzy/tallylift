import { useEventCallback } from '@fluentui/react-components';
import * as React from 'react';
import { pullPlanForward } from '../../../lib/commands/early-plan';
import { formatDate, todayIso } from '../../../lib/dates';
import { parseLog } from '../../../lib/parse-log';
import type { WritableStore } from '../../../lib/store/fs-store';
import { showToast } from '../../toast';
import { strings } from './strings';
import type { SplitInfo } from './useSplitInfoState';

interface Options {
  store: WritableStore;
  split: SplitInfo | null;
  /** The session the split says is next, as the day it would write. */
  proposal: { date: string; text: string } | null;
  /** Read everything again. */
  reset: () => void;
}

/** The two writes Train starts from a tap: Start the next session, and Resume a paused split. */
export function useSplitActionsState({ store, split, proposal, reset }: Options) {
  const [busy, setBusy] = React.useState(false);
  const run = async (job: (athlete: string) => Promise<unknown>) => {
    if (!split) return;
    setBusy(true);
    try {
      await job(split.athlete);
      reset();
    } finally {
      setBusy(false);
    }
  };
  // false from createDay: the day already has a file (from the coach or another device); it is shown as it is.
  // Training early (#878): the plan ahead for this session comes to today instead of a new day being written.
  const startDay = async (athlete: string, day: { date: string; text: string }) => {
    const { session } = parseLog(day.text);
    // A proposal left over from before midnight must not take today's plan back to yesterday.
    const from = day.date === todayIso() ? await pullPlanForward(store, athlete, session, day.date) : null;
    if (from) return showToast(strings.movedEarly({ session, date: formatDate(from) }));
    await store.createDay(athlete, day.date, day.text);
  };
  const start = useEventCallback(() => void (proposal && run(athlete => startDay(athlete, proposal))));
  const resume = useEventCallback(() => void run(athlete => store.setSplitStatus(athlete, 'active')));
  return { busy, start, resume };
}
