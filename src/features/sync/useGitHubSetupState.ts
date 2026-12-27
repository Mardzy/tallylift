import { zodResolver } from '@hookform/resolvers/zod';
import * as React from 'react';
import { useForm, useWatch, type Control } from 'react-hook-form';
import { parseRepo } from '../../../lib/store/github-api';
import { connect, PublicRepositoryError, type GitHubConfig } from '../../data/github-sync';
import { SecretStoreError } from '../../shared/secrets';
import { useSettingsStore } from '../../shared/settings';
import useDarkMode from '../../useDarkMode';
import { emptyGitHubSetup, githubConfigFrom, githubSetupSchema, type GitHubSetupValues } from './githubSetupSchema';
import { strings } from './strings';

export interface GitHubSetupOptions {
  /** After the token was checked and saved. */
  onConnected: (config: GitHubConfig) => Promise<void>;
  onBack?: () => void;
}

export interface GitHubSetupState {
  control: Control<GitHubSetupValues>;
  busy: boolean;
  /** Why connecting did not work, in words, or null. */
  error: string | null;
  /** `onSubmit` of the form: stops the page reload, checks the fields and connects. */
  submit: (event: React.BaseSyntheticEvent) => void;
  back: (() => void) | undefined;
  /** The repository typed is public: say so, and Connect becomes "Connect anyway". */
  publicRepo: boolean;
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
  /** The repository text GitHub said is public; the warning goes when the box changes. */
  const [publicFor, setPublicFor] = React.useState<string | null>(null);
  const repoText = useWatch({ control: form.control, name: 'repo' });
  const publicRepo = publicFor !== null && publicFor === repoText;
  const mirrored = useSettingsStore(s => s.leftHanded);
  const dark = useDarkMode();
  const connectNow = React.useCallback(
    async (values: GitHubSetupValues) => {
      const config = githubConfigFrom(values, parseRepo);
      setBusy(true);
      setError(null);
      try {
        await connect(config, { allowPublic: publicRepo });
        await onConnected(config);
      } catch (e) {
        if (e instanceof PublicRepositoryError) setPublicFor(values.repo);
        else if (e instanceof SecretStoreError && e.unavailable) setError(strings.setup.noSecretService);
        else setError(e instanceof Error ? e.message : String(e));
      } finally {
        setBusy(false);
      }
    },
    [onConnected, publicRepo],
  );
  const submit = React.useMemo(() => form.handleSubmit(connectNow), [form, connectNow]);
  /** Every submit starts clean, so a message about an earlier attempt never sits beside a field error. */
  const submitFresh = React.useCallback(
    (event: React.BaseSyntheticEvent) => {
      setError(null);
      void submit(event);
    },
    [submit],
  );
  return {
    control: form.control,
    busy,
    error,
    submit: submitFresh,
    back: onBack,
    publicRepo,
    mirrored,
    dark,
  };
}
