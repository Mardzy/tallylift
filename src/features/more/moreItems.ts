import type { IconTileColour } from '../../ui';

export type MoreGroupId = 'you' | 'training' | 'app';
export type MoreItemId =
  'profile' | 'quickAdd' | 'splits' | 'exercises' | 'settings' | 'githubSync' | 'aiCoach' | 'about' | 'flagExample';

/** What decides whether an item shows: nothing (always), a connected GitHub sync, or a feature flag. */
export type MoreCondition = 'syncConnected' | 'flagExample';

export interface MoreItem {
  id: MoreItemId;
  group: MoreGroupId;
  /** The screen it opens. */
  href: string;
  tile: IconTileColour;
  /** Absent: always shown. */
  when?: MoreCondition;
}

/**
 * Every More item, in display order. The More screen (under 1024 px) and the sidebar (from 1024 px) show this list.
 * GitHub sync opens Settings until its own screen, `#/more/sync`, arrives with #91.
 */
export const MORE_ITEMS: readonly MoreItem[] = [
  { id: 'profile', group: 'you', href: '#/profile', tile: 'blue' },
  { id: 'quickAdd', group: 'you', href: '#/profile/quick-add', tile: 'yellow' },
  { id: 'splits', group: 'training', href: '#/splits', tile: 'purple' },
  { id: 'exercises', group: 'training', href: '#/exercises', tile: 'orange' },
  { id: 'settings', group: 'app', href: '#/more/settings', tile: 'slate' },
  { id: 'githubSync', group: 'app', href: '#/more/settings', tile: 'teal', when: 'syncConnected' },
  { id: 'aiCoach', group: 'app', href: '#/more/coach', tile: 'green' },
  { id: 'about', group: 'app', href: '#/more/about', tile: 'pink' },
  { id: 'flagExample', group: 'app', href: '#/more/flag-example', tile: 'red', when: 'flagExample' },
];

export const MORE_GROUPS: readonly MoreGroupId[] = ['you', 'training', 'app'];

export interface MoreGroup {
  id: MoreGroupId;
  items: MoreItem[];
}

/** The items to show, by group: those whose condition holds, in order, and no group left empty. */
export function visibleGroups(on: Record<MoreCondition, boolean>): MoreGroup[] {
  return MORE_GROUPS.map(id => ({
    id,
    items: MORE_ITEMS.filter(item => item.group === id && (!item.when || on[item.when])),
  })).filter(group => group.items.length > 0);
}

/**
 * The items a route belongs to: those whose link is the longest prefix of it (`#/profile/quick-add` is Quick add, not
 * Profile; `#/splits/Pull%20A` is Splits). Items sharing one link are all current (Settings and GitHub sync, until
 * #91 gives sync its own screen). Empty when none matches, such as on Train.
 */
export function itemsForRoute(route: string, items: readonly MoreItem[]): MoreItemId[] {
  const at = `#/${route}`;
  const hits = items.filter(item => at === item.href || at.startsWith(`${item.href}/`));
  const longest = Math.max(0, ...hits.map(item => item.href.length));
  return hits.filter(item => item.href.length === longest).map(item => item.id);
}
