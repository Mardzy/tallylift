import { useQueryClient } from '@tanstack/react-query';
import type { WritableStore } from '../../../lib/store/fs-store';
import { dataKeys } from '../../data/hooks';
import { useSettingsStore } from '../../shared/settings';
import { useChangeSessionState } from './useChangeSessionState';
import { useMovePlanState } from './useMovePlanState';
import { usePlanSessionState } from './usePlanSessionState';
import { useRemovePlanState } from './useRemovePlanState';
import { useSplitInfoState } from './useSplitInfoState';
import { useWeeksState } from './useWeeksState';

/** What a calendar day can do with its plan: plan a session or several weeks, change, move or remove (#875, #877). */
export function useDayPlanState({ store, onMoved }: { store: WritableStore; onMoved: (date: string) => void }) {
  const client = useQueryClient();
  const info = useSplitInfoState(store);
  const units = useSettingsStore(s => s.units);
  // As Train does after a write: drop its proposal at once, then read everything again.
  const onDone = () => {
    client.setQueryData(dataKeys.proposal(), null);
    return client.invalidateQueries({ queryKey: dataKeys.all });
  };
  const refresh = () => void onDone();
  return {
    add: usePlanSessionState({ store, info, units, onDone }),
    weeks: useWeeksState({ store, info, units, onDone }),
    change: useChangeSessionState({ store, info, units, onDone: refresh }),
    move: useMovePlanState({ store, info, units, onDone: refresh, onMoved }),
    remove: useRemovePlanState({ store, info, onDone: refresh }).remove,
  };
}

export type DayPlanState = ReturnType<typeof useDayPlanState>;
