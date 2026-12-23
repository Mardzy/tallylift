import type { Decorator } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { writeDataDir } from '../../src/app/dataFolder';
import { connect, dirFor, disconnect, githubFs } from '../../src/data/github-sync';
import { sampleFiles } from '../../src/data/sample';
import type { DataFs } from '../../lib/store/fs-store';
import type { Sync } from '../../lib/store/synced-fs';
import { GOOD_TOKEN, installFakeGitHub, type FakeGitHub } from './fakeGitHub';

/** Where the synced device stands when the story opens. */
export type SyncScene = 'synced' | 'waiting' | 'offline' | 'conflict' | 'copies';

const REPO_REF = { owner: 'me', repo: 'training', branch: 'main' };
/** The planned day in the sample, and the one line the device and GitHub both change in the conflict scenes. */
const DAY = 'athletes/sam/log/2026-12-11.md';
const LINE = '- Cable Curl: 20 x 10, 15 x 10';
const MINE = '- Cable Curl: 20 x 10, 15 x 8';
const THEIRS = '- Cable Curl: 20 x 10, 15 x 12';

async function arrange(scene: SyncScene, fs: DataFs & Sync, gh: FakeGitHub): Promise<void> {
  const day = (await fs.readText(DAY)) ?? '';
  if (scene === 'waiting' || scene === 'offline') await fs.writeText(DAY, day.replace(LINE, MINE));
  if (scene === 'offline') {
    gh.down = true;
    await fs.sync();
  }
  if (scene === 'conflict' || scene === 'copies') {
    await fs.writeText(DAY, day.replace(LINE, MINE));
    await gh.external({ [DAY]: day.replace(LINE, THEIRS) });
    await fs.sync();
  }
  if (scene === 'copies') await fs.resolve(DAY, 'theirs');
}

/**
 * Connect this device to the fake repository holding the sample data, run the first sync, and put the sync in `scene`.
 * Resolves with what to undo. `cancelled` is checked between steps, so a story that unmounts mid-setup stops early.
 */
async function setUp(scene: SyncScene, cancelled: () => boolean): Promise<() => void> {
  const { gh, undo } = installFakeGitHub(sampleFiles);
  const undoAll = () => {
    gh.down = true; // a sync still running fails offline, instead of reaching the real network once `fetch` is back
    void disconnect().catch(() => undefined); // stops the running sync and forgets the repo and token in memory
    void gh.idle().then(() => setTimeout(undo, 0));
  };
  try {
    await disconnect().catch(() => undefined); // the last story's connection, if it is still running
    if (cancelled()) return undoAll;
    await connect({ ...REPO_REF, token: GOOD_TOKEN });
    writeDataDir(dirFor(REPO_REF));
    const fs = githubFs(() => undefined);
    if (!fs || cancelled()) return undoAll;
    await fs.sync(); // the first pull: the repository's files are now the local copy
    if (!cancelled()) await arrange(scene, fs, gh);
    return undoAll;
  } catch (error) {
    undoAll(); // a failed setup leaves no fake in front of `fetch`
    throw error;
  }
}

// Setups run one at a time, so a StrictMode remount never has two touching the one running sync.
let queue: Promise<unknown> = Promise.resolve();

/**
 * This device is connected to a fake GitHub repository (`me/training`, branch `main`) holding the sample data, with
 * the sync in `scene`: synced, one change waiting, offline with a change waiting, a file that needs a choice, or a copy
 * set aside by Keep GitHub's. The app draws once the scene is ready. `withScreen({ github })` puts it around the app
 * and inside the seed and the clock; it must be outside `AppProviders`, which reads the data folder when it mounts. The
 * fake `fetch` and the connection are undone when the story unmounts.
 */
export function GitHubScene({ scene, children }: { scene: SyncScene; children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<Error | null>(null);
  useEffect(() => {
    setReady(false);
    let gone = false;
    let undo: (() => void) | undefined;
    const run = queue.then(async () => {
      if (gone) return;
      try {
        undo = await setUp(scene, () => gone);
        if (!gone) setReady(true);
      } catch (error) {
        if (!gone) setFailure(error instanceof Error ? error : new Error(String(error)));
      }
    });
    queue = run;
    return () => {
      gone = true;
      void run.then(() => undo?.()); // runs once, whether setup finished before or after the unmount
    };
  }, [scene]);
  if (failure) throw failure;
  return ready ? <>{children}</> : null;
}

function FakeFetch({ children }: { children: React.ReactNode }) {
  useEffect(() => installFakeGitHub(sampleFiles).undo, []);
  return <>{children}</>;
}

/**
 * Only the fake GitHub in front of `fetch` (no connection): for the setup form, whose Connect checks a token against
 * `me/training`. The real `fetch` comes back when the story unmounts.
 */
export const withFakeGitHub: Decorator = (Story, context) => (
  <FakeFetch key={context.id}>
    <Story />
  </FakeFetch>
);
