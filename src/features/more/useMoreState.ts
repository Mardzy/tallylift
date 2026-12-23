import { useSettingsStore } from '../../shared/settings';
import { isNewer, useUpdateStore, type UpdateState } from '../../shared/updates';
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
  const found = useUpdateStore(s => s.available);
  // Checked again here: the app may have been updated since the release was saved.
  const update = found && isNewer(found.version) ? found : null;
  return { groups, counts, mirrored, update };
}
