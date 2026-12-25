import type { Route, Tab } from '../../routes';

/** How the app is navigated at the current width (docs/design/flows/navigation.md#navigation-by-size). */
export type NavLayout = 'bar' | 'rail' | 'sidebar';

/** Under 600 px a bottom bar, 600 to 1023 px a rail, from 1024 px a sidebar. */
export function layoutFor(width: { medium: boolean; large: boolean }): NavLayout {
  if (width.large) {
    return 'sidebar';
  }
  return width.medium ? 'rail' : 'bar';
}

export interface Destination {
  tab: Tab;
  href: string;
}

/** The three destinations, in the order of the bar and the rail. */
export const DESTINATIONS: readonly Destination[] = [
  { tab: 'today', href: '#/today' },
  { tab: 'history', href: '#/history' },
  { tab: 'more', href: '#/more' },
];

/** The destinations the sidebar lists itself: the More screen is replaced by the rows under it. */
export function sidebarDestinations(): Destination[] {
  return DESTINATIONS.filter(d => d.tab !== 'more');
}

/** From 1024 px there is no More screen: its rows are in the sidebar, so #/more goes to the first of them. */
export function leavesMore(route: string, layout: NavLayout): boolean {
  return layout === 'sidebar' && route === 'more';
}

export const MORE_REDIRECT = '#/profile';

/**
 * Where Back goes from a screen: its parent route. None on a destination (no parent), and none from 1024 px on a
 * screen that is a sidebar item (`sidebarHrefs`), since the sidebar is beside it. Never `history.back()`.
 */
export function backFor(
  entry: Pick<Route, 'parent'>,
  params: Record<string, string>,
  route: string,
  layout: NavLayout,
  sidebarHrefs: readonly string[],
): string | null {
  if (!entry.parent) {
    return null;
  }
  if (layout === 'sidebar' && sidebarHrefs.includes(`#/${route}`)) {
    return null;
  }
  return entry.parent(params);
}

/** The AI coach's button is on every screen except the AI coach's own (its settings, About and key screens). */
export function showsCoachButton(route: string): boolean {
  return route !== 'more/coach' && !route.startsWith('more/coach/');
}

/** The exercise's own screens: reached from Train's Edit (inside the exercise peek) as well as from the library under More. */
const EXERCISE_PATHS = ['exercises/:id', 'exercises/:id/edit'];

/**
 * The tab that stays highlighted. An exercise's screens belong to More, but opened from Train (`from` is the tab
 * the person came from) they keep Train highlighted, and so does Edit under them.
 */
export function tabFor(entry: Pick<Route, 'path' | 'tab'>, from: Tab | null): Tab {
  return from === 'today' && EXERCISE_PATHS.includes(entry.path) ? 'today' : entry.tab;
}

/**
 * The tab the navigation marks current. The sidebar lists Exercises itself, so there only that row is current
 * (one `aria-current`); the bar and rail keep `tabFor`'s rule.
 */
export function currentTab(entry: Pick<Route, 'tab'>, tab: Tab, layout: NavLayout): Tab {
  return layout === 'sidebar' ? entry.tab : tab;
}
