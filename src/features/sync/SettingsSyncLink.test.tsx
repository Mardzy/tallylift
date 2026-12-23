import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useUpdateStore } from '../../shared/updates';
import { SettingsSyncLink } from './SettingsSyncLink';

afterEach(() => {
  cleanup();
  useUpdateStore.setState({ checkOnSync: true });
});

describe('SettingsSyncLink', () => {
  it('is one row that opens the sync screen', () => {
    render(<SettingsSyncLink />);
    expect(screen.getByRole('link', { name: /^GitHub sync/ }).getAttribute('href')).toBe('#/more/sync');
  });

  it('has the update-check switch on, and turns it off and on', () => {
    render(<SettingsSyncLink />);
    const toggle = screen.getByRole('switch', { name: 'Check for updates when syncing' }) as HTMLInputElement;
    expect(toggle.checked).toBe(true);
    fireEvent.click(toggle);
    expect(useUpdateStore.getState().checkOnSync).toBe(false);
    fireEvent.click(toggle);
    expect(useUpdateStore.getState().checkOnSync).toBe(true);
  });

  it('describes the switch with its hint', () => {
    render(<SettingsSyncLink />);
    const toggle = screen.getByRole('switch', { name: 'Check for updates when syncing' });
    const hint = document.getElementById(toggle.getAttribute('aria-describedby') ?? '');
    expect(hint?.textContent).toContain('at most once a day');
  });

  it('forgets a found release when the switch is turned off', () => {
    useUpdateStore.setState({ available: { version: '99.0.0', url: 'https://github.com/Mardzy/tallylift/releases/' } });
    render(<SettingsSyncLink />);
    fireEvent.click(screen.getByRole('switch', { name: 'Check for updates when syncing' }));
    expect(useUpdateStore.getState()).toMatchObject({ checkOnSync: false, available: null });
  });
});
