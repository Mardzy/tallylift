import { DataProvider } from '../../data/hooks';
import { SettingsSyncLink } from '../../features/sync';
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
  return <DataProvider source={source}>{entry.render({ ...context, connectGitHub, sync })}</DataProvider>;
}
