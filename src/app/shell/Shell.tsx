import { useStoreContext } from '../storeContext';
import { FirstRunGate } from './FirstRunGate';
import { ShellContainer } from './ShellContainer';

/** The app: the welcome screen until a data folder is open, then the navigation and the open screen. */
export function Shell() {
  const open = useStoreContext(s => Boolean(s.dir && s.store && s.source));
  return open ? <ShellContainer /> : <FirstRunGate />;
}
