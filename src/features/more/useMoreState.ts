import { useSettingsStore } from '../../shared/settings';
import { useUpdateStore, type UpdateState } from '../../shared/updates';
import type { MoreGroup, MoreItemId } from './moreItems';
import { useMoreCounts } from './useMoreCounts';
import { useMoreGroups } from './useMoreGroups';

export interface MoreState {
  groups: MoreGroup[];
  /** The count beside a row, by item: GitHub sync's files that need a choice. */
  counts: Partial<Record<MoreItemId, number>>;
  /** Left-handed mode: rows and the title bar read from the right. */
  mirrored: boolean;
  /** The newer release the app knows of, or null. */
  update: UpdateState['available'];
}

export function useMoreState(): MoreState {
  const groups = useMoreGroups();
  const counts = useMoreCounts();
  const mirrored = useSettingsStore(s => s.leftHanded);
  const update = useUpdateStore(s => s.available);
  return { groups, counts, mirrored, update };
}
