import * as React from 'react';
import { FirstRun } from '../../features/first-run';
import { GitHubSetup } from '../../features/sync';
import { useFirstRunState } from './useFirstRunState';

/** The welcome screen, shown while no data folder is open. The GitHub step is the sync feature's screen, wired in here. */
export function FirstRunGate() {
  const { onGitHub, ...props } = useFirstRunState();
  const renderGitHub = React.useCallback(
    (onBack: () => void) => <GitHubSetup onConnected={onGitHub} onBack={onBack} />,
    [onGitHub],
  );
  return <FirstRun {...props} renderGitHub={renderGitHub} />;
}
