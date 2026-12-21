// Every screen the app can show, in one table. A silo adds or changes a screen here, never in Shell.tsx.
//
// A path is matched segment by segment against the hash (#/splits/Pull%20A/edit):
//   "splits"           exactly #/splits
//   "splits/new"       a fixed second segment
//   "splits/:session"  any second segment, passed decoded as params.session
//   "more/*"           #/more and anything under it
// The first row that matches wins, so put fixed segments before :params.
import type { ReactNode } from 'react';
import exercises from '../exercises.json';
import type { WritableStore } from '../lib/store/fs-store';
import type { ExerciseNames } from '../lib/types';
import Page from './Page';
import OneOff from './OneOff';
import PopularSplits from './PopularSplits';
import Wizard from './Wizard';
import Exercises, { ExerciseDetail, ExerciseFormPage } from './ExercisesScreen';
import { MeasurementsEditPage, Profile, ProfileEditPage } from './ProfileScreen';
import { SessionDetailPage, SessionFormPage, SlotFormPage, SplitFormPage, Splits } from './SessionsScreen';
import About from './AboutScreen';
import History, { ReviewScreen } from './HistoryScreen';
import SettingsScreen from './SettingsScreen';
import LogSet from './LogSet';
import Workout from './Workout';
import { FlagExample, FlagsScreen, GalleryScreen, strings as developerStrings } from './features/developer';
import { isFlagOn, type FlagName } from './shared/flags';

/** The bottom-bar tab a screen belongs to: it stays highlighted while that screen is open. */
export type Tab = 'today' | 'history' | 'more';

/** What a screen gets from the shell. */
export type RouteContext = {
  store: WritableStore;
  /** The data folder, or "(browser demo, in memory)". */
  dir: string;
  /** Bumped after every write, so screens re-read the data. */
  revision: number;
  /** Call after a write. */
  onChanged: () => void;
  /** Forget the data folder and go back to setup. */
  changeFolder: () => void;
  /** The GitHub sync card for Settings, when sync is set up. */
  sync?: ReactNode;
  /** The path's :params, URI-decoded. */
  params: Record<string, string>;
};

/** `flag`: the route exists only while that feature flag is on; otherwise its link goes home like an unknown one. */
export type Route = { path: string; tab: Tab; render: (c: RouteContext) => ReactNode; flag?: FlagName };

const library = exercises as ExerciseNames;

export const ROUTES: Route[] = [
  // Train
  { path: 'today', tab: 'today', render: c => <Workout store={c.store} onSaved={c.onChanged} revision={c.revision} /> },
  { path: 'oneoff', tab: 'today', render: c => <OneOff store={c.store} library={library} onChanged={c.onChanged} /> },
  // Results
  { path: 'history', tab: 'history', render: c => <History store={c.store} revision={c.revision} /> },
  { path: 'history/review/:id', tab: 'history', render: c => <ReviewScreen id={c.params.id!} /> },
  {
    path: 'history/:day',
    tab: 'history',
    render: c => <Workout store={c.store} onSaved={c.onChanged} revision={c.revision} day={c.params.day!} />,
  },
  // Splits
  {
    path: 'splits',
    tab: 'more',
    render: c => <Splits store={c.store} revision={c.revision} onChanged={c.onChanged} />,
  },
  {
    path: 'splits/~edit',
    tab: 'more',
    render: c => <SplitFormPage store={c.store} revision={c.revision} onChanged={c.onChanged} />,
  },
  { path: 'splits/~popular', tab: 'more', render: () => <PopularSplits /> },
  {
    path: 'splits/new',
    tab: 'more',
    render: c => <SessionFormPage store={c.store} revision={c.revision} session={null} onChanged={c.onChanged} />,
  },
  {
    path: 'splits/:session',
    tab: 'more',
    render: c => (
      <SessionDetailPage store={c.store} revision={c.revision} session={c.params.session!} onChanged={c.onChanged} />
    ),
  },
  {
    path: 'splits/:session/edit',
    tab: 'more',
    render: c => (
      <SessionFormPage store={c.store} revision={c.revision} session={c.params.session!} onChanged={c.onChanged} />
    ),
  },
  {
    path: 'splits/:session/slot/:slot',
    tab: 'more',
    render: c => (
      <SlotFormPage
        store={c.store}
        revision={c.revision}
        session={c.params.session!}
        slot={c.params.slot!}
        onChanged={c.onChanged}
      />
    ),
  },
  {
    path: 'build',
    tab: 'more',
    render: c => <Wizard store={c.store} library={library} revision={c.revision} onChanged={c.onChanged} />,
  },
  // Exercise library
  { path: 'exercises', tab: 'more', render: c => <Exercises store={c.store} revision={c.revision} /> },
  {
    path: 'exercises/new',
    tab: 'more',
    render: c => <ExerciseFormPage store={c.store} revision={c.revision} id={null} onChanged={c.onChanged} />,
  },
  {
    path: 'exercises/:id',
    tab: 'more',
    render: c => <ExerciseDetail store={c.store} revision={c.revision} id={c.params.id!} onChanged={c.onChanged} />,
  },
  {
    path: 'exercises/:id/edit',
    tab: 'more',
    render: c => <ExerciseFormPage store={c.store} revision={c.revision} id={c.params.id!} onChanged={c.onChanged} />,
  },
  // Profile and settings
  {
    path: 'profile',
    tab: 'more',
    render: c => <Profile store={c.store} revision={c.revision} onChanged={c.onChanged} />,
  },
  {
    path: 'profile/edit',
    tab: 'more',
    render: c => <ProfileEditPage store={c.store} revision={c.revision} weight={undefined} onChanged={c.onChanged} />,
  },
  {
    path: 'profile/weight/:date',
    tab: 'more',
    render: c => (
      <ProfileEditPage
        store={c.store}
        revision={c.revision}
        weight={c.params.date === 'new' ? null : c.params.date}
        onChanged={c.onChanged}
      />
    ),
  },
  {
    path: 'profile/measurements/:date',
    tab: 'more',
    render: c => (
      <MeasurementsEditPage
        store={c.store}
        revision={c.revision}
        date={c.params.date === 'new' ? null : c.params.date!}
        onChanged={c.onChanged}
      />
    ),
  },
  {
    path: 'profile/settings',
    tab: 'more',
    render: c => <SettingsScreen dir={c.dir} onChangeFolder={c.changeFolder} sync={c.sync} />,
  },
  {
    path: 'profile/quick-add',
    tab: 'more',
    render: c => (
      <Page title="Quick add">
        <LogSet store={c.store} dir={c.dir} onSaved={c.onChanged} />
      </Page>
    ),
  },
  {
    path: 'profile/settings/developer',
    tab: 'more',
    render: () => (
      <Page title={developerStrings.flagsTitle}>
        <FlagsScreen />
      </Page>
    ),
  },
  {
    path: 'profile/settings/developer/gallery',
    tab: 'more',
    render: () => (
      <Page title={developerStrings.galleryTitle}>
        <GalleryScreen />
      </Page>
    ),
  },
  // Behind the flagExample flag (#64): shows that a flagged route stays hidden until the flag is on.
  {
    path: 'more/flag-example',
    tab: 'more',
    flag: 'flagExample',
    render: () => (
      <Page title={developerStrings.exampleTitle}>
        <FlagExample />
      </Page>
    ),
  },
  // About
  { path: 'more/*', tab: 'more', render: () => <About /> },
];

/** Old links that still work: a path matching `from` is replaced by `to` (same pattern syntax as ROUTES). */
export const REDIRECTS: { from: string; to: string }[] = [
  { from: 'build/*', to: 'build' }, // the old blank-split entry: the builder starts with that choice now
  { from: 'sessions/*', to: 'today' }, // the old Sessions tab: Train shows the active workout now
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
