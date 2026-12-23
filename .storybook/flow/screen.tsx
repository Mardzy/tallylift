import { useEffect } from 'react';
import type { Decorator } from '@storybook/react-vite';
import { resetChatStore } from '../../src/features/chat';
import { AppProviders } from '../../src/app/AppProviders';
import type { CannedReply } from '../../src/shared/testing/chatMock';
import { FrozenClock, SampleData, useOnce } from './decorators';
import { LongHistory } from './longHistory';
import { WithFiles } from './withFiles';
import { FreshInstall } from './withFreshInstall';
import { GitHubScene, type SyncScene } from './withGitHub';
import { ChatMock } from './withChatMock';

/** What `withScreen` sets up around a screen story. Every option is off unless named. */
export interface ScreenOptions {
  /** The hash route the screen reads, without `#/` (for example `today`). Left alone when omitted. */
  route?: string;
  /** A mocked Claude for the AI coach: each request gets the next reply; `key: false` leaves the saved key out. */
  chat?: { replies: CannedReply[]; key?: boolean };
  /** Start as on a first launch: no data folder, the health notice not yet agreed. */
  freshInstall?: boolean;
  /** Sam's data plus about a year of made-up earlier days and reviews. Not with `freshInstall`, which clears it (fresh install wins). */
  longHistory?: boolean;
  /** Connect to a fake GitHub holding the sample data, with the sync in this state. Not with `freshInstall`, `files` or `longHistory`. */
  github?: SyncScene;
  /** Replace the data folder's files (path to text, as `sampleFiles`): for a story whose state is data. Not with `longHistory` or `freshInstall`. */
  files?: Record<string, string>;
}

/** Storybook's own roots, which Fluent's modal hides while it is open and does not unhide when a story unmounts with it open. */
const STORYBOOK_ROOTS = ['storybook-root', 'storybook-docs', 'storybook-highlights-root'];

function showStorybookRoots(): void {
  for (const id of STORYBOOK_ROOTS) {
    const root = document.getElementById(id);
    root?.removeAttribute('aria-hidden');
    root?.removeAttribute('inert');
  }
}

function resetCoach(): void {
  resetChatStore();
  showStorybookRoots();
}

/** The coach's open flag lives in a module-level store, which Storybook keeps between stories: close it on setup and teardown, and unhide the page the old modal hid (idempotent, so StrictMode's second run is harmless). */
function FreshCoach({ children }: { children: React.ReactNode }) {
  useOnce(resetCoach);
  useEffect(() => {
    showStorybookRoots();
    return resetCoach;
  }, []);
  return <>{children}</>;
}

function Route({ route, children }: { route?: string | undefined; children: React.ReactNode }) {
  useOnce(() => {
    if (route) history.replaceState(null, '', `#/${route}`);
  });
  return <>{children}</>;
}

/**
 * The one decorator a screen story needs. It draws the story's own render (the screen) inside `AppProviders`, on the
 * bundled sample data (athlete Sam, kg), with the clock frozen at 2026-12-11 09:00 until the story unmounts. Options
 * add a route, a mocked Claude, a fresh install, a long history or the data folder's files. Setup runs in the first render, outermost first
 * (seed, clock, history, fresh install, chat, files, GitHub, route), so each layer reads what the one outside it wrote.
 *
 * Use it as `decorators: [withScreen({ route: 'today' })]`, or per story in `decorators`.
 */
export const withScreen =
  (options: ScreenOptions = {}): Decorator =>
  (Story, context) => {
    let body = (
      <Route route={options.route}>
        <AppProviders>
          <Story />
        </AppProviders>
      </Route>
    );
    if (options.github) body = <GitHubScene scene={options.github}>{body}</GitHubScene>;
    if (options.files) body = <WithFiles files={options.files}>{body}</WithFiles>;
    if (options.chat) {
      body = (
        <ChatMock replies={options.chat.replies} withKey={options.chat.key ?? true}>
          {body}
        </ChatMock>
      );
    }
    if (options.freshInstall) body = <FreshInstall>{body}</FreshInstall>;
    if (options.longHistory) body = <LongHistory>{body}</LongHistory>;
    return (
      <SampleData key={context.id}>
        <FrozenClock>
          <FreshCoach>{body}</FreshCoach>
        </FrozenClock>
      </SampleData>
    );
  };
