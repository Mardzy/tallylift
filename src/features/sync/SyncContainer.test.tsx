import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

  it('Back goes up to More, or home when the shell shows no Back', () => {
    const { rerender } = render(
      <SyncContainer dir="/some/folder" changeFolder={vi.fn()} connectGitHub={vi.fn()} back="#/more" />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(location.hash).toBe('#/more');
    rerender(<SyncContainer dir="/some/folder" changeFolder={vi.fn()} connectGitHub={vi.fn()} back={null} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(location.hash).toBe('#/today');
  });
});
