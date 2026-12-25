import { useEventCallback } from '@fluentui/react-components';
import { dirFor, disconnect, githubFs, type GitHubConfig } from '../../data/github-sync';
import { COACH } from '../../features/first-run';
import { setFirstRun } from '../../shared/onboarding';
import { useStoreContext } from '../storeContext';

/**
 * Open a GitHub repository as the data folder once its token was checked and saved: the welcome screen's Connect and
 * the GitHub sync screen's Connect (#761) both end here. Throws the sync error when the first pull fails.
 */
export function useConnectGitHubState(): (config: GitHubConfig) => Promise<void> {
  const { onPulled, setDir } = useStoreContext(s => s);
  return useEventCallback(async (config: GitHubConfig) => {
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
}
