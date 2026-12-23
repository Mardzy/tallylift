import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { Answer } from './Answer';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Answer', () => {
  it('shows a link to a day as a button that opens it', () => {
    stubMatchMedia(360);
    location.hash = '#/today';
    render(<Answer text="Bench was 80 for 8. [Open Wed 16 Dec](#/results/2026-12-16)" />);
    fireEvent.click(screen.getByRole('button', { name: 'Open Wed 16 Dec, opens a screen' }));
    expect(location.hash).toBe('#/history/2026-12-16');
  });
  it('shows an external link and an unknown route as plain text', () => {
    stubMatchMedia(360);
    render(<Answer text="Try [this](https://example.com) or [that](#/nowhere)." />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('Try this or that.')).toBeTruthy();
  });
});
