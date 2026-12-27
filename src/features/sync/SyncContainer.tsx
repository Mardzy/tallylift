import type { GitHubConfig } from '../../data/github-sync';
import { isGitHubDir } from '../../data/github-sync';
import { GitHubSetup } from './GitHubSetup';
import { SyncProvider } from './SyncContext';
import { SyncScreen } from './SyncScreen';
import type { SyncOptions } from './useSyncState';

export interface SyncContainerProps extends SyncOptions {
  /** Open the repository as the data folder, after the token was checked and saved. */
  connectGitHub: (config: GitHubConfig) => Promise<void>;
}

/** The sync screen with its state, or the connect step while the data folder is not a GitHub repository. */
export function SyncContainer({ connectGitHub, ...options }: SyncContainerProps) {
  if (!isGitHubDir(options.dir)) {
    return <GitHubSetup inApp onConnected={connectGitHub} backHref={options.back} />;
  }
  return (
    <SyncProvider {...options}>
      <SyncScreen />
    </SyncProvider>
  );
}
