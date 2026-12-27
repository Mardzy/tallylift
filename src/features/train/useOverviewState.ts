import type { WritableStore } from '../../../lib/store/fs-store';
import { showLoad } from '../../../lib/units';
import { useSettingsStore } from '../../shared/settings';
import { useSession, useSessionIndex } from '../../data/hooks';
import { isDone } from './entry';
import { useSplitRulesState } from './useSplitRulesState';
import { strings } from './strings';
import { readDoneByHand } from '../../shared/storage/useTrainProgressStore';

/** What the Overview shows: today's session, each exercise with how far it is, and whether it counts as done. */
export interface OverviewOptions {
  store: WritableStore;
}

export function useOverviewState({ store }: OverviewOptions) {
  const rules = useSplitRulesState(store);
  const units = useSettingsStore(s => s.units);
  const index = useSessionIndex();
  const date = index.data?.initialDate ?? null;
  const session = useSession(date);
  const manual = date ? readDoneByHand(date) : [];
  const rows = (session.data?.rows ?? []).map(row => ({
    row,
    done: isDone(row, manual),
    goals: row.goals
      .map(g => strings.overviewGoal({ load: showLoad(g.load, units), reps: g.reps }))
      .join(strings.overviewJoin),
  }));
  return {
    title: session.data?.title ?? '',
    rows,
    rules,
    loading: index.isLoading || session.isLoading,
    error: index.error ?? session.error,
  };
}
