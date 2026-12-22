import { useConflictCount } from '../../shared/sync';
import type { MoreItemId } from './moreItems';

/** The numbers More shows beside rows: GitHub sync's files that need a choice. A row with nothing to count has no entry. */
export function useMoreCounts(): Partial<Record<MoreItemId, number>> {
  const conflicts = useConflictCount();
  return conflicts > 0 ? { githubSync: conflicts } : {};
}
