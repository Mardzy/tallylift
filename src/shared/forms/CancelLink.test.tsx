import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CancelLink } from './CancelLink';
import { trackHistory } from './historyGuard';

const settle = () => new Promise(done => setTimeout(done, 80));

describe('CancelLink', () => {
  it('steps back to the parent instead of pushing it', async () => {
    trackHistory();
    history.pushState(null, '', '#/today');
    await settle();
    history.pushState(null, '', '#/oneoff');
    await settle();
    const length = history.length;
    render(<CancelLink href="#/today">Cancel</CancelLink>);
    fireEvent.click(screen.getByRole('link', { name: 'Cancel' }));
    await settle();
    expect(location.hash).toBe('#/today');
    expect(history.length).toBe(length);
  });
});
