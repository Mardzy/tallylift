// Welcome screen step: connect a GitHub repo (the coach plugin's data folder) with a fine-grained token.
import { useState } from 'react';
import { Button, Input } from '@fluentui/react-components';
import { parseRepo } from '../lib/store/github-api';
import { connect, type GitHubConfig } from './data/github-sync';
import Page from './Page';

const field = { display: 'block', margin: '0 0 14px', fontWeight: 600 } as const;
const input = { width: '100%', minHeight: 48, marginTop: 4 } as const;
const hint = { display: 'block', fontWeight: 400, fontSize: 14, marginTop: 4, opacity: 0.8 } as const;
const TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new';

export default function GitHubSetup({
  onConnected,
  onBack,
}: {
  onConnected: (config: GitHubConfig) => Promise<void>;
  onBack: () => void;
}) {
  const [repo, setRepo] = useState('');
  const [branch, setBranch] = useState('main');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    const r = parseRepo(repo);
    if (!r) return setError('Enter the repository as owner/name, for example "me/training".');
    if (!token.trim()) return setError('Paste a GitHub token.');
    const config: GitHubConfig = { ...r, branch: branch.trim() || 'main', token: token.trim() };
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
  };
  return (
    <Page
      title="TallyLift"
      subtitle="Sync with GitHub"
      lead="Keep your log in the same GitHub repository as your coach data, so your phone, laptop and coach chats all see it."
    >
      <form onSubmit={e => (e.preventDefault(), void submit())} noValidate>
        <label style={field}>
          Repository
          <Input
            aria-label="Repository"
            placeholder="owner/training"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            value={repo}
            onChange={(_, v) => setRepo(v.value)}
            size="large"
            style={input}
          />
        </label>
        <label style={field}>
          Branch
          <Input
            aria-label="Branch"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            value={branch}
            onChange={(_, v) => setBranch(v.value)}
            size="large"
            style={input}
          />
        </label>
        <label style={field}>
          Token
          <Input
            aria-label="Token"
            type="password"
            autoComplete="off"
            value={token}
            onChange={(_, v) => setToken(v.value)}
            size="large"
            style={input}
          />
          <span style={hint}>
            Make a{' '}
            <a href={TOKEN_URL} target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>
              fine-grained token
            </a>{' '}
            for this one repository with Contents: Read and write. It stays on this device and is never written to your
            data.
          </span>
        </label>
        {error && (
          <p role="alert" style={{ color: 'crimson', margin: '0 0 12px' }}>
            {error}
          </p>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Button
            type="submit"
            appearance="primary"
            size="large"
            disabled={busy}
            style={{ width: '100%', minHeight: 56 }}
          >
            {busy ? 'Connecting…' : 'Connect'}
          </Button>
          <Button appearance="transparent" size="large" style={{ minHeight: 48 }} onClick={onBack}>
            Back
          </Button>
        </div>
      </form>
    </Page>
  );
}
