import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { applyBumpMissed } from '../../../lib/commands/plans';
import type { WritableStore } from '../../../lib/store/fs-store';
import { dataKeys } from '../../data/hooks';
import { useSettingsStore } from '../../shared/settings';
import { useToday } from '../../shared/useToday';

/**
 * Missed plans move along by the bump rule (#577) when Train opens: a plan whose day passed unstarted and every later
 * plan shift to the next planned date, so nothing is skipped and a missed day no longer holds Train (#599). It asks
 * nothing and says nothing; with no plans it reads the logs and writes nothing. A failure is left for the next open.
 */
export function useBumpMissedState(store: WritableStore): void {
  const client = useQueryClient();
  const units = useSettingsStore(s => s.units);
  // Again when the date turns on an open window, so yesterday's unstarted plan moves on (#822).
  const today = useToday();
  const running = React.useRef(false);
  React.useEffect(() => {
    if (running.current) return;
    running.current = true;
    void (async () => {
      try {
        const athlete = await store.defaultAthlete();
        const moved = await applyBumpMissed(store, { athlete, units, today });
        if (moved.length) await client.invalidateQueries({ queryKey: dataKeys.all });
      } catch {
        // Nothing was lost: the same moves are worked out again from the files the next time Train opens.
      } finally {
        running.current = false;
      }
    })();
  }, [store, client, units, today]);
}
