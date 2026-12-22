import type { InputOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { parseRepo } from '../../../lib/store/github-api';
import { connect, type GitHubConfig } from '../../data/github-sync';
import { useSettingsStore } from '../../shared/settings';
import useDarkMode from '../../useDarkMode';
import { strings } from './strings';

type InputChange = (event: React.ChangeEvent<HTMLInputElement>, data: InputOnChangeData) => void;

export interface GitHubSetupOptions {
  /** After the token was checked and saved. */
  onConnected: (config: GitHubConfig) => Promise<void>;
  onBack: () => void;
}

export interface GitHubSetupState {
  repo: string;
  branch: string;
  token: string;
  /** `onChange` handlers for the three fields. */
  changeRepo: InputChange;
  changeBranch: InputChange;
  changeToken: InputChange;
  busy: boolean;
  /** Why connecting did not work, in words, or null. */
  error: string | null;
  /** `onSubmit` of the form: stops the page reload and connects. */
  submit: (event: React.SyntheticEvent) => void;
  back: () => void;
  mirrored: boolean;
  /** The dark theme is on. */
  dark: boolean;
}

/** The connect form on the welcome screen: repository, branch and token, checked before anything is saved. */
export function useGitHubSetupState({ onConnected, onBack }: GitHubSetupOptions): GitHubSetupState {
  const [repo, setRepo] = React.useState('');
  const [branch, setBranch] = React.useState('main');
  const [token, setToken] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const dark = useDarkMode();
  const connectNow = React.useCallback(async () => {
    const parsed = parseRepo(repo);
    if (!parsed) return setError(strings.setup.repoInvalid);
    if (!token.trim()) return setError(strings.setup.tokenMissing);
    const config: GitHubConfig = { ...parsed, branch: branch.trim() || 'main', token: token.trim() };
    setBusy(true);
    setError(null);
    try {
      await connect(config);
      await onConnected(config);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, [repo, branch, token, onConnected]);
  const changeRepo = React.useCallback<InputChange>((_, data) => setRepo(data.value), []);
  const changeBranch = React.useCallback<InputChange>((_, data) => setBranch(data.value), []);
  const changeToken = React.useCallback<InputChange>((_, data) => setToken(data.value), []);
  const submit = React.useCallback(
    (event: React.SyntheticEvent) => {
      event.preventDefault();
      void connectNow();
    },
    [connectNow],
  );
  return {
    repo,
    branch,
    token,
    changeRepo,
    changeBranch,
    changeToken,
    busy,
    error,
    submit,
    back: onBack,
    mirrored,
    dark,
  };
}
