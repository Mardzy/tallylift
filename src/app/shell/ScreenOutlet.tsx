import { DataProvider } from '../../data/hooks';
import SyncCard from '../../SyncCard';
import { useShellContext } from './shellContext';

/** The open screen: the route's own render, inside the data provider legacy screens read from. */
export function ScreenOutlet() {
  const leaving = useShellContext(s => s.leaving);
  const { entry, context, source, revision, github, onChanged, leaveGitHub } = useShellContext(s => s.screen);
  if (leaving) {
    return null; // from 1024 px #/more is never shown: no frame of it before the redirect
  }
  const sync = github ? <SyncCard onChanged={onChanged} onDisconnect={leaveGitHub} /> : undefined;
  return (
    <DataProvider source={source} revision={revision}>
      {entry.render({ ...context, sync })}
    </DataProvider>
  );
}
