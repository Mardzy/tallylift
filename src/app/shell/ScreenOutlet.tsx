import { DataProvider } from '../../data/hooks';
import SyncCard from '../../SyncCard';
import { useShellContext } from './shellContext';

/** The open screen: the route's own render, inside the data provider legacy screens read from. */
export function ScreenOutlet() {
  const { entry, context, source, revision, github, onChanged, leaveGitHub } = useShellContext(s => s.screen);
  const sync = github ? <SyncCard onChanged={onChanged} onDisconnect={leaveGitHub} /> : undefined;
  return (
    <DataProvider source={source} revision={revision}>
      {entry.render({ ...context, sync })}
    </DataProvider>
  );
}
