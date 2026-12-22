import { useFlag } from '../../shared/flags';
import { useSyncStore } from '../../shared/sync';
import { visibleGroups, type MoreGroup } from './moreItems';

/** The More items to show right now: GitHub sync only while connected, the flag example only while its flag is on. */
export function useMoreGroups(): MoreGroup[] {
  const syncConnected = useSyncStore(s => s.state !== null);
  const flagExample = useFlag('flagExample');
  return visibleGroups({ syncConnected, flagExample });
}
