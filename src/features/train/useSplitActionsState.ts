import { useEventCallback } from '@fluentui/react-components';
import * as React from 'react';
import type { WritableStore } from '../../../lib/store/fs-store';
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
  const start = useEventCallback(
    () => void (proposal && run(athlete => store.createDay(athlete, proposal.date, proposal.text))),
  );
  const resume = useEventCallback(() => void run(athlete => store.setSplitStatus(athlete, 'active')));
  return { busy, start, resume };
}
