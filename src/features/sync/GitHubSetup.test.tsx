import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as github from '../../data/github-sync';
import { GitHubSetup } from './GitHubSetup';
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
    expect(github.connect).toHaveBeenCalledWith({
      owner: 'me',
      repo: 'training',
      branch: 'main',
      token: 'github_pat_x',
    });
  });

  it('shows why it did not connect, as an alert', async () => {
    vi.mocked(github.connect).mockRejectedValue(new Error("GitHub didn't accept that token."));
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    fill('Repository', 'me/training');
    fill('Token', 'bad');
    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    expect((await screen.findByRole('alert')).textContent).toContain("didn't accept that token");
  });

  it('goes back', () => {
    render(<GitHubSetup onConnected={onConnected} onBack={onBack} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledOnce();
  });
});
