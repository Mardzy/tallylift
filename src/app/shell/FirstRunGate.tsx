import FirstRun from '../../FirstRun';
import { useFirstRunState } from './useFirstRunState';

/** The welcome screen, shown while no data folder is open. */
export function FirstRunGate() {
  const props = useFirstRunState();
  return <FirstRun {...props} />;
}
