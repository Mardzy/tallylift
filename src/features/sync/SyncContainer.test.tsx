import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SyncContainer } from './SyncContainer';
import { stubNoAnimation } from '../../ui/noAnimation';

stubNoAnimation();
afterEach(cleanup);

describe('SyncContainer', () => {
  it('shows the connect step, not home, while the data folder is not a GitHub repository (#761)', () => {
    location.hash = '#/more/sync';
    render(<SyncContainer dir="/some/folder" changeFolder={vi.fn()} connectGitHub={vi.fn()} back="#/more" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Sync with GitHub' })).toBeTruthy();
    expect(screen.getByLabelText('Repository')).toBeTruthy();
    expect(screen.getByText(/instead of what you see now/)).toBeTruthy();
    expect(location.hash).toBe('#/more/sync');
  });

  it('has Back to More in the title bar, and none when the shell shows no Back (#930)', () => {
    const { rerender } = render(
      <SyncContainer dir="/some/folder" changeFolder={vi.fn()} connectGitHub={vi.fn()} back="#/more" />,
    );
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more');
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    rerender(<SyncContainer dir="/some/folder" changeFolder={vi.fn()} connectGitHub={vi.fn()} back={null} />);
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });
});
