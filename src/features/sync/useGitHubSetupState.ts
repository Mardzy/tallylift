import { zodResolver } from '@hookform/resolvers/zod';
import * as React from 'react';
import { useForm, type Control } from 'react-hook-form';
import { parseRepo } from '../../../lib/store/github-api';
import { connect, type GitHubConfig } from '../../data/github-sync';
import { useSettingsStore } from '../../shared/settings';
import useDarkMode from '../../useDarkMode';
import { emptyGitHubSetup, githubConfigFrom, githubSetupSchema, type GitHubSetupValues } from './githubSetupSchema';

export interface GitHubSetupOptions {
  /** After the token was checked and saved. */
  onConnected: (config: GitHubConfig) => Promise<void>;
  onBack: () => void;
}

export interface GitHubSetupState {
  control: Control<GitHubSetupValues>;
  busy: boolean;
  /** Why connecting did not work, in words, or null. */
  error: string | null;
  /** `onSubmit` of the form: stops the page reload, checks the fields and connects. */
  submit: (event: React.BaseSyntheticEvent) => void;
  back: () => void;
  mirrored: boolean;
  /** The dark theme is on. */
  dark: boolean;
}

/** The connect form on the welcome screen: repository, branch and token, checked before anything is saved. */
export function useGitHubSetupState({ onConnected, onBack }: GitHubSetupOptions): GitHubSetupState {
  const form = useForm<GitHubSetupValues>({
    resolver: zodResolver(githubSetupSchema(parseRepo)),
    defaultValues: emptyGitHubSetup,
  });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const dark = useDarkMode();
  const connectNow = React.useCallback(
    async (values: GitHubSetupValues) => {
      const config = githubConfigFrom(values, parseRepo);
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
    },
    [onConnected],
  );
  const submit = React.useMemo(() => form.handleSubmit(connectNow), [form, connectNow]);
  return {
    control: form.control,
    busy,
    error,
    submit: event => void submit(event),
    back: onBack,
    mirrored,
    dark,
  };
}
