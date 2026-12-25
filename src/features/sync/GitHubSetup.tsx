import type { GitHubConfig } from '../../data/github-sync';
import { TitleBar } from '../../ui';
import { SetupForm } from './SetupForm';
import { SetupFrame } from './SetupFrame';
import { strings } from './strings';
import { useGitHubSetupState } from './useGitHubSetupState';

export interface GitHubSetupProps {
  /** After the token was checked and saved. */
  onConnected: (config: GitHubConfig) => Promise<void>;
  /** Back to the choice of how to start. */
  onBack: () => void;
  /** Inside the app (More > GitHub sync): no welcome-screen frame, and a note that the data shown changes. */
  inApp?: boolean;
}

/** The welcome screen's step that connects a GitHub repository (the coach plugin's data folder) with a token. */
export function GitHubSetup({ onConnected, onBack, inApp = false }: GitHubSetupProps) {
  const state = useGitHubSetupState({ onConnected, onBack });
  const page = (
    <main>
      <TitleBar title={strings.setup.title} mirrored={state.mirrored} />
      <SetupForm state={state} inApp={inApp} />
    </main>
  );
  return inApp ? page : <SetupFrame dark={state.dark}>{page}</SetupFrame>;
}
