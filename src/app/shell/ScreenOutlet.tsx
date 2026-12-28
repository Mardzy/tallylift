import { DataProvider } from '../../data/hooks';
import { SettingsSyncLink } from '../../features/sync';
import { FolderGate } from './FolderGate';
import { useShellContext } from './shellContext';
import { useConnectGitHubState } from './useConnectGitHubState';

/** The open screen: the route's own render, inside the data provider legacy screens read from. */
export function ScreenOutlet() {
  const connectGitHub = useConnectGitHubState();
  const leaving = useShellContext(s => s.leaving);
  const { entry, context, source, github } = useShellContext(s => s.screen);
  if (leaving) {
    return null; // from 1024 px #/more is never shown: no frame of it before the redirect
  }
  const sync = github ? <SettingsSyncLink /> : undefined;
  const keepOpen = entry.path === 'more' || entry.path.startsWith('more/');
  return (
    <FolderGate keepOpen={keepOpen}>
      <DataProvider source={source}>{entry.render({ ...context, connectGitHub, sync })}</DataProvider>
    </FolderGate>
  );
}
