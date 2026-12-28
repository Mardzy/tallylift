// Every screen the app can show, in one table made from one route module per feature (src/features/<name>/routes.tsx).
// A feature adds or changes its screens in its own module, never here.
//
// A path is matched segment by segment against the hash (#/splits/Pull%20A/edit):
//   "splits"           exactly #/splits
//   "splits/new"       a fixed second segment
//   "splits/:session"  any second segment, passed decoded as params.session
//   "more/*"           #/more and anything under it
// The first row that matches wins, so put fixed segments before :params. Rows keep the order of the modules below.
import type { ReactNode } from 'react';
import type { DataFs, WritableStore } from '../lib/store/fs-store';
import type { GitHubConfig } from './data/github-sync';
import type { ExportResult } from './data/save-export';
import { routes as about } from './features/about/routes';
import { routes as chatSettings } from './features/chat-settings/routes';
import { routes as developer } from './features/developer/routes';
import { routes as firstRun } from './features/first-run/routes';
import { routes as library } from './features/library/routes';
import { routes as more } from './features/more/routes';
import { routes as profile } from './features/profile/routes';
import { resultsRoutes, type RenderDay } from './features/results/routes';
import { routes as splits } from './features/splits/routes';
import { routes as sync } from './features/sync/routes';
import { routes as train } from './features/train/routes';
import { DayView } from './features/train';
import { isFlagOn, type FlagName } from './shared/flags';

/** The bottom-bar tab a screen belongs to: it stays highlighted while that screen is open. */
export type Tab = 'today' | 'history' | 'more';

/** What a screen gets from the shell. */
export type RouteContext = {
  store: WritableStore;
  /** The data folder, or "(browser demo, in memory)". */
  dir: string;
  /** Forget the data folder and go back to setup. */
  changeFolder: () => void;
  /** Open a GitHub repository as the data folder, after its token was checked and saved (the sync screen's Connect). */
  connectGitHub: (config: GitHubConfig) => Promise<void>;
  /** The folder is the bundled sample data: Settings offers Reset and Stop instead of the folder row. */
  sampleData: boolean;
  /** Put the sample files back, dropping what was added to them. */
  resetSampleData: () => Promise<void>;
  /** Zip the data folder and let the person save it: what was saved, or null when they cancelled. */
  exportData: () => Promise<ExportResult | null>;
  /** The data folder's files, to restore a backup into. */
  restoreTarget: () => DataFs;
  /** A backup was written into the data folder: end the sample data, and read everything again. */
  restored: () => Promise<void>;
  /** The GitHub sync card for Settings, when sync is set up. */
  sync?: ReactNode;
  /** The path's :params, URI-decoded. */
  params: Record<string, string>;
  /** Where the screen's Back goes (its parent route), or null when it has none here: a destination, or a sidebar item. */
  back: string | null;
};

/**
 * `flag`: the route exists only while that feature flag is on; otherwise its link goes home like an unknown one.
 * `parent`: the hash Back goes to (`#/splits`), up one level and never back in history, so deep links and reloads
 * work. Absent on the destinations: Train, Results and More (docs/design/flows/navigation.md#back-navigation).
 * `titled`: the screen draws its own `TitleBar` and shows Back from `RouteContext.back`; a route without it gets a Back bar
 * from the shell above its screen (every route is titled today).
 */
export type Route = {
  path: string;
  tab: Tab;
  render: (c: RouteContext) => ReactNode;
  flag?: FlagName;
  parent?: (params: Record<string, string>) => string;
  titled?: boolean;
};

/** Results' day slot, filled with Train's past-day view. */
const renderDay: RenderDay = (day, c) => <DayView key={day} store={c.store} day={day} />;

export const ROUTES: Route[] = [
  ...train,
  ...resultsRoutes(renderDay),
  ...firstRun, // before splits: its fixed splits/~popular must win over splits/:session
  ...splits,
  ...library,
  ...profile,
  ...more,
  ...developer,
  ...chatSettings,
  ...about,
  ...sync,
];

/** Old links that still work: a path matching `from` is replaced by `to` (same pattern syntax as ROUTES). */
export const REDIRECTS: { from: string; to: string }[] = [
  { from: 'build/*', to: 'build' }, // the old blank-split entry: the builder starts with that choice now
  { from: 'sessions/*', to: 'today' }, // the old Sessions tab: Train shows the active workout now
  { from: 'profile/settings', to: 'more/settings' }, // Settings opens from More, so it lives under it
  { from: 'profile/settings/developer', to: 'more/settings/developer' },
];

/** Where an empty or unknown hash goes. */
export const HOME = 'today';

/** The params of `path` if it matches the hash route `route` (no leading #/), else null. */
export function match(path: string, route: string): Record<string, string> | null {
  const want = path.split('/');
  const got = route.split('/').filter(Boolean);
  const rest = want.at(-1) === '*';
  if (rest) want.pop();
  if (rest ? got.length < want.length : got.length !== want.length) return null;
  const params: Record<string, string> = {};
  for (const [i, w] of want.entries()) {
    const g = got[i]!;
    if (w.startsWith(':')) {
      try {
        params[w.slice(1)] = decodeURIComponent(g);
      } catch {
        return null; // a malformed %-escape is not a link to anything
      }
    } else if (w !== g) return null;
  }
  return params;
}

/** The route the hash resolves to after redirects: a known path, or HOME. `redirected` says the address bar should change. */
export function resolve(
  route: string,
  isOn: (flag: FlagName) => boolean = isFlagOn,
): {
  route: string;
  entry: Route;
  params: Record<string, string>;
  redirected: boolean;
} {
  let to = route;
  for (const r of REDIRECTS) if (match(r.from, to)) to = r.to;
  for (const entry of ROUTES) {
    if (entry.flag && !isOn(entry.flag)) continue;
    const params = match(entry.path, to);
    if (params) return { route: to, entry, params, redirected: to !== route };
  }
  const home = ROUTES.find(r => r.path === HOME)!;
  return { route: HOME, entry: home, params: {}, redirected: true };
}
