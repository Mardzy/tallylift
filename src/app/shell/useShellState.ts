import * as React from 'react';
import { useCoachButtonVisible } from '../../shared/coach';
import { replaceRoute } from '../../shared/forms';
import { isGitHubDir } from '../../data/github-sync';
import { itemsForRoute, MORE_ITEMS, useMoreGroups, type MoreItemId } from '../../features/more';
import { useSettingsStore } from '../../shared/settings';
import type { RouteContext, Tab } from '../../routes';
import { breakpointLarge, breakpointMedium } from '../../ui';
import { useMediaQuery } from '../../ui/ListDetail/useMediaQuery';
import useDarkMode from '../../useDarkMode';
import { useSampleData } from '../useSampleData';
import { useStore, useStoreContext } from '../storeContext';
import type { SessionSource } from '../../data/source';
import {
  backFor,
  currentTab,
  layoutFor,
  leavesMore,
  MORE_REDIRECT,
  showsCoachButton,
  tabFor,
  type NavLayout,
} from './navModel';
import { useDocumentTitle } from './useDocumentTitle';
import { useFocusOnRoute } from './useFocusOnRoute';
import { useScrollOnRoute } from './useScrollOnRoute';
import { useRoute, type ResolvedRoute } from './useRoute';

export interface ShellState {
  layout: NavLayout;
  leftHanded: boolean;
  dark: boolean;
  /** The destination that stays highlighted. */
  tab: ResolvedRoute['entry']['tab'];
  /** The More items the screen belongs to, for the sidebar. */
  currentMore: MoreItemId[];
  /** #/more is open but the sidebar replaces it: the shell is about to go to Profile, so it paints nothing. */
  leaving: boolean;
  /** Where the shell's Back goes: null on a destination, from 1024 px on a sidebar item, and on a screen with its own. */
  back: string | null;
  /** The AI coach's floating button is shown: not on the AI coach's own screens. */
  coachButton: boolean;
  /** Everything the open screen is rendered from. */
  screen: {
    entry: ResolvedRoute['entry'];
    context: Omit<RouteContext, 'sync' | 'connectGitHub'>;
    source: SessionSource;
    github: boolean;
  };
}

const MORE_HREFS = MORE_ITEMS.map(item => item.href);

/** What the shell shows: the route, the navigation for this width, Back, and what the open screen needs. */
export function useShellState(): ShellState {
  const route = useRoute();
  const layout = layoutFor({
    medium: useMediaQuery(`(min-width: ${breakpointMedium})`),
    large: useMediaQuery(`(min-width: ${breakpointLarge})`),
  });
  const leftHanded = useSettingsStore(s => s.leftHanded);
  const dark = useDarkMode();
  const groups = useMoreGroups();
  const store = useStore();
  const { dir, source, changeFolder, resetSampleData, exportData } = useStoreContext(s => s);
  const sampleData = useSampleData(dir);

  // From 1024 px the sidebar holds More's rows, so #/more goes to the first one (replacing the address).
  React.useEffect(() => {
    if (leavesMore(route.route, layout)) {
      replaceRoute(MORE_REDIRECT);
    }
  }, [route.route, layout]);

  // The tab the person came from, so an exercise opened from Train keeps Train highlighted (adjusting state
  // while rendering, not in an effect).
  const [visit, setVisit] = React.useState<{ route: string; tab: Tab; from: Tab | null }>({
    route: route.route,
    tab: route.entry.tab,
    from: null,
  });
  const tab = tabFor(route.entry, visit.route === route.route ? visit.from : visit.tab);
  if (visit.route !== route.route) setVisit({ route: route.route, tab, from: visit.tab });

  const back = backFor(route.entry, route.params, route.route, layout, MORE_HREFS);
  useScrollOnRoute(route.route, back);
  useDocumentTitle(route.route);
  useFocusOnRoute(route.route);
  const currentMore = React.useMemo(
    () =>
      itemsForRoute(
        route.route,
        groups.flatMap(group => group.items),
      ),
    [route.route, groups],
  );

  const screen = React.useMemo(() => {
    if (!dir || !source) {
      throw new Error('no data folder is open');
    }
    return {
      entry: route.entry,
      context: {
        store,
        dir,
        changeFolder,
        sampleData,
        resetSampleData,
        exportData,
        params: route.params,
        back,
      },
      source,
      github: isGitHubDir(dir),
    };
  }, [route.entry, route.params, store, dir, source, changeFolder, sampleData, resetSampleData, exportData, back]);
  const leaving = leavesMore(route.route, layout);
  const coachVisible = useCoachButtonVisible();
  return {
    layout,
    leftHanded,
    dark,
    tab: currentTab(route.entry, tab, layout),
    currentMore,
    leaving,
    back,
    coachButton: showsCoachButton(route.route) && coachVisible,
    screen,
  };
}
