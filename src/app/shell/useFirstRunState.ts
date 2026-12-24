import { isTauri } from '@tauri-apps/api/core';
import { appDataDir } from '@tauri-apps/api/path';
import { open } from '@tauri-apps/plugin-dialog';
import { useEventCallback } from '@fluentui/react-components';
import { dirFor, disconnect, githubFs } from '../../data/github-sync';
import { seed } from '../../data/sample';
import { tauriFs } from '../../data/tauri-fs';
import type { GitHubConfig } from '../../data/github-sync';
import { COACH, type FirstRunProps, type StartKind } from '../../features/first-run';
import { setFirstRun } from '../../shared/onboarding';
import { leaveOverlay } from '../../ui/useBackToClose';
import { BROWSER_DIR, clearDemoFiles, saveDemoFiles } from '../dataFolder';
import { useStoreContext } from '../storeContext';

/** What the welcome screen needs to open a data folder: the browser demo, the app's own folder, GitHub or a picked folder. */
export interface FirstRunState extends Omit<FirstRunProps, 'renderGitHub'> {
  /** After a GitHub repo was connected (token checked and saved). */
  onGitHub: (config: GitHubConfig) => Promise<void>;
}

export function useFirstRunState(): FirstRunState {
  const { onPulled, setDir } = useStoreContext(s => s);

  const onStart = useEventCallback(async (files: Record<string, string>, kind: StartKind) => {
    setFirstRun(kind);
    if (!isTauri()) {
      saveDemoFiles(files);
      setDir(BROWSER_DIR);
      if (kind === 'wizard') {
        leaveOverlay(() => void (location.hash = '#/build'));
      }
      return;
    }
    const target = await appDataDir();
    const out = tauriFs(target);
    for (const [path, text] of Object.entries(files)) {
      const folder = path.split('/').slice(0, -1).join('/');
      if (folder) {
        await out.mkdirp(folder);
      }
      await out.writeText(path, text);
    }
    setDir(target);
    if (kind === 'wizard') {
      leaveOverlay(() => void (location.hash = '#/build'));
    }
  });

  const onSample = useEventCallback(async () => {
    setFirstRun(null);
    if (!isTauri()) {
      clearDemoFiles();
      setDir(BROWSER_DIR);
      return;
    }
    const target = await appDataDir();
    await seed(tauriFs(target));
    setDir(target);
  });

  const onGitHub = useEventCallback(async (config: GitHubConfig) => {
    // First pull before showing anything, so the screens open on the repo's data.
    const synced = githubFs(onPulled);
    const result = synced ? await synced.sync() : { ok: false as const, error: 'Not connected.' };
    if (!result.ok) {
      await disconnect().catch(() => undefined); // the sync error is the one to show
      throw new Error(result.error);
    }
    if (synced && !(await synced.exists('.coach.json'))) {
      await synced.writeText('.coach.json', COACH('me')); // an empty repo becomes a data folder
    }
    setFirstRun('empty');
    setDir(dirFor(config));
  });

  const onFolder = useEventCallback(async () => {
    const picked = (await open({ directory: true, title: 'Choose data folder' })) as string | null;
    if (picked) {
      setDir(picked);
    }
  });

  return { canPickFolder: isTauri(), onStart, onSample, onGitHub, onFolder };
}
