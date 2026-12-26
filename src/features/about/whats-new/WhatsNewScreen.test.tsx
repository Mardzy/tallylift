import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSettings } from '../../../shared/settings';
import type { Release } from './changelog';
import { WhatsNewScreen } from './WhatsNewScreen';

afterEach(() => {
  cleanup();
  setSettings({ leftHanded: false });
});

const releases: Release[] = [
  { version: '0.6.0', date: '2026-12-26', entries: [{ group: 'New', text: 'Swipe a set to delete it.' }] },
  { version: '0.5.0', date: '2026-12-01', entries: [{ group: 'Fixes', text: 'The timer no longer jumps.' }] },
];

describe('WhatsNewScreen', () => {
  it('has a title and Back to About', () => {
    render(<WhatsNewScreen back="#/more/about" releases={releases} />);
    expect(screen.getByRole('heading', { level: 1, name: "What's new" })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more/about');
  });

  it('lists each release with its changes and what they are filed under', () => {
    render(<WhatsNewScreen back={null} releases={releases} />);
    expect(screen.getByText('Version 0.6.0, 2026-12-26')).toBeTruthy();
    expect(screen.getByText('Swipe a set to delete it.')).toBeTruthy();
    expect(screen.getByText('Fixes')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });

  it('renders two identical entries without a duplicate key warning', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const same: Release = {
      version: '0.6.0',
      date: '2026-12-26',
      entries: Array(2).fill({ group: 'Fixes', text: 'Same.' }),
    };
    render(<WhatsNewScreen back={null} releases={[same]} />);
    expect(screen.getAllByText('Same.')).toHaveLength(2);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('says so when there are no release notes yet', () => {
    render(<WhatsNewScreen back={null} releases={[]} />);
    expect(document.body.textContent).toContain('no release notes yet');
  });
});
