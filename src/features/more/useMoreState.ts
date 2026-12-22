import { useSettingsStore } from '../../shared/settings';
import type { MoreGroup } from './moreItems';
import { useMoreGroups } from './useMoreGroups';

export interface MoreState {
  groups: MoreGroup[];
  /** Left-handed mode: rows and the title bar read from the right. */
  mirrored: boolean;
}

export function useMoreState(): MoreState {
  const groups = useMoreGroups();
  const mirrored = useSettingsStore(s => s.leftHanded);
  return { groups, mirrored };
}
