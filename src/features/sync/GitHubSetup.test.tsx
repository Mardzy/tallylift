import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as github from '../../data/github-sync';
import { SecretStoreError } from '../../shared/secrets';
import { GitHubSetup } from './GitHubSetup';
import { strings } from './strings';
import { stubNoAnimation } from '../../ui/noAnimation';

vi.mock('../../data/github-sync', async importOriginal => ({
  ...(await importOriginal<typeof import('../../data/github-sync')>()),
  connect: vi.fn(),
}));

const onConnected = vi.fn();
const onBack = vi.fn();

stubNoAnimation();
beforeEach(() => {
  vi.mocked(github.connect).mockReset().mockResolvedValue(undefined);
  onConnected.mockReset().mockResolvedValue(undefined);
  onBack.mockReset();
});
afterEach(cleanup);

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('GitHubSetup', () => {
  it('is titled Sync with GitHub, with a repository, branch and token field and a link to make a token', () => {
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Sync with GitHub' })).toBeTruthy();
    expect((screen.getByLabelText('Branch') as HTMLInputElement).value).toBe('main');
    expect(screen.getByLabelText('Token').getAttribute('type')).toBe('password');
    expect(screen.getByRole('link', { name: 'fine-grained token' }).getAttribute('href')).toContain('github.com');
  });

  it('connects with what was typed', async () => {
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    fill('Repository', 'me/training');
    fill('Token', 'github_pat_x');
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(onConnected).toHaveBeenCalledOnce());
    expect(github.connect).toHaveBeenCalledWith(
      { owner: 'me', repo: 'training', branch: 'main', token: 'github_pat_x' },
      { allowPublic: false },
    );
  });

  it('says there is no secret service when the device has nowhere to keep the token', async () => {
    vi.mocked(github.connect).mockRejectedValueOnce(new SecretStoreError('set', 'githubToken', true));
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    fill('Repository', 'me/training');
    fill('Token', 'github_pat_x');
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect((await screen.findByText(strings.setup.noSecretService)).textContent).toContain('secret service');
    expect(onConnected).not.toHaveBeenCalled();
  });

  it('warns about a public repository instead of connecting, and Connect anyway connects it', async () => {
    vi.mocked(github.connect).mockRejectedValueOnce(new github.PublicRepositoryError());
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    fill('Repository', 'me/open');
    fill('Token', 'github_pat_x');
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    const warning = await screen.findByRole('alert');
    expect(warning.textContent).toContain('This repository is public');
    expect(onConnected).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Connect anyway' }));
    await waitFor(() => expect(onConnected).toHaveBeenCalledOnce());
    expect(github.connect).toHaveBeenLastCalledWith(expect.objectContaining({ repo: 'open' }), { allowPublic: true });
  });

  it('drops the public warning when the repository is changed', async () => {
    vi.mocked(github.connect).mockRejectedValueOnce(new github.PublicRepositoryError());
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    fill('Repository', 'me/open');
    fill('Token', 'github_pat_x');
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await screen.findByRole('alert');
    fill('Repository', 'me/other');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Connect' })).toBeTruthy();
  });

  it('shows why it did not connect, as an alert', async () => {
    vi.mocked(github.connect).mockRejectedValue(new Error("GitHub didn't accept that token."));
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    fill('Repository', 'me/training');
    fill('Token', 'bad');
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect((await screen.findByRole('alert')).textContent).toContain("didn't accept that token");
  });

  it('names a bad repository and a missing token under their fields, and connects nothing', async () => {
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    fill('Repository', 'training');
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(2));
    const text = screen.getAllByRole('alert').map(a => a.textContent);
    expect(text).toEqual(['Enter the repository as owner/name, for example "me/training".', 'Paste a GitHub token.']);
    expect(github.connect).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByLabelText('Repository'));
  });

  it('keeps the repository and branch boxes plain text for typing exactly, and the token hidden', () => {
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    const repo = screen.getByLabelText('Repository');
    expect(repo.getAttribute('autocapitalize')).toBe('off');
    expect(repo.getAttribute('spellcheck')).toBe('false');
    expect(screen.getByLabelText('Token').getAttribute('type')).toBe('password');
    expect(screen.getByLabelText('Token').getAttribute('autocomplete')).toBe('off');
  });

  it('trims the branch and defaults it to main', async () => {
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    fill('Repository', 'me/training');
    fill('Branch', '  ');
    fill('Token', ' github_pat_x ');
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await waitFor(() => expect(onConnected).toHaveBeenCalledOnce());
    expect(github.connect).toHaveBeenCalledWith(
      { owner: 'me', repo: 'training', branch: 'main', token: 'github_pat_x' },
      { allowPublic: false },
    );
  });

  it('goes back', () => {
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledOnce();
  });
});
