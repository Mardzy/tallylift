import { isTauri } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';
import { useEventCallback } from '@fluentui/react-components';
import { appDataDir } from '../../data/appDataDir';
import { seed } from '../../data/sample';
import { tauriFs } from '../../data/tauri-fs';
import type { GitHubConfig } from '../../data/github-sync';
import { COACH, type FirstRunProps, type StartKind } from '../../features/first-run';
import { setFirstRun } from '../../shared/onboarding';
import { leaveOverlay } from '../../ui/useBackToClose';
import { BROWSER_DIR, clearDemoFiles, restoredDemoFs, saveDemoFiles } from '../dataFolder';
import { useStoreContext } from '../storeContext';
import { strings } from './strings';
import { useConnectGitHubState } from './useConnectGitHubState';

/** What the welcome screen needs to open a data folder: the browser demo, the app's own folder, GitHub or a picked folder. */
export interface FirstRunState extends Omit<FirstRunProps, 'renderGitHub'> {
  /** After a GitHub repo was connected (token checked and saved). */
  onGitHub: (config: GitHubConfig) => Promise<void>;
}

export function useFirstRunState(): FirstRunState {
  const { setDir } = useStoreContext(s => s);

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

  const restoreTarget = useEventCallback(async () => (isTauri() ? tauriFs(await appDataDir()) : restoredDemoFs()));

  const onRestored = useEventCallback(async () => {
    const out = await restoreTarget();
    if (!(await out.exists('.coach.json'))) {
      await out.writeText('.coach.json', COACH((await out.listDirs('athletes'))[0] ?? 'me'));
    }
    setFirstRun('empty');
    setDir(isTauri() ? await appDataDir() : BROWSER_DIR);
  });

  const onGitHub = useConnectGitHubState();

  const onFolder = useEventCallback(async () => {
    // Without `recursive` the app may read only the folder's direct children, not athletes/<id>/… (#987).
    const picked = (await open({ directory: true, recursive: true, title: 'Choose data folder' })) as string | null;
    if (!picked) return;
    // A folder without the athlete marker opens to nothing but read errors, so it is refused here.
    if (!(await tauriFs(picked).exists('.coach.json'))) {
      throw new Error(strings.folder.pickedNotCoach);
    }
    setDir(picked);
  });

  return { canPickFolder: isTauri(), onStart, onSample, onGitHub, onFolder, restoreTarget, onRestored };
}
