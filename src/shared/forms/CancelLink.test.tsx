import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CancelLink } from './CancelLink';
import { trackHistory } from './historyGuard';

const settle = () => new Promise(done => setTimeout(done, 80));

async function link(hash: string) {
  history.pushState(null, '', hash);
  await settle();
}

describe('CancelLink', () => {
  afterEach(cleanup);

  it('steps back to the parent instead of pushing it', async () => {
    trackHistory();
    await link('#/cl-today');
    await link('#/cl-oneoff');
    const length = history.length;
    render(<CancelLink href="#/cl-today">Cancel</CancelLink>);
    fireEvent.click(screen.getByRole('link', { name: 'Cancel' }));
    await settle();
    expect(location.hash).toBe('#/cl-today');
    expect(history.length).toBe(length);
  });

  it('stays a link when the entry before is not the parent (a deep link)', async () => {
    trackHistory();
    await link('#/cl-other');
    await link('#/cl-form');
    render(<CancelLink href="#/cl-parent">Cancel</CancelLink>);
    // fireEvent returns false when the click was cancelled: a link nobody cancels is followed.
    expect(fireEvent.click(screen.getByRole('link', { name: 'Cancel' }))).toBe(true);
    expect(screen.getByRole('link', { name: 'Cancel' }).getAttribute('href')).toBe('#/cl-parent');
  });
});
