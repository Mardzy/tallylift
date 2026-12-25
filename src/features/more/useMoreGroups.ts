import { useFlag } from '../../shared/flags';
import { visibleGroups, type MoreGroup } from './moreItems';

/** The More items to show right now: all of them, except the flag example, which shows only while its flag is on. */
export function useMoreGroups(): MoreGroup[] {
  const flagExample = useFlag('flagExample');
  return visibleGroups({ flagExample });
}
