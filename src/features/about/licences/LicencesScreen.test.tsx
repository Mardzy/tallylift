import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSettings } from '../../../shared/settings';
import { LicencesScreen, NOTICES_URL } from './LicencesScreen';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => true) }));
vi.mock('@tauri-apps/api/core', () => tauri);
const opener = vi.hoisted(() => ({ openUrl: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@tauri-apps/plugin-opener', () => opener);

afterEach(() => {
  cleanup();
  opener.openUrl.mockClear();
  setSettings({ leftHanded: false });
});

describe('LicencesScreen', () => {
  it('has a title and Back to About', () => {
    render(<LicencesScreen back="#/more/about" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Open-source licences' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more/about');
  });

  it('says the app is MIT and has no Back when the shell shows one', () => {
    render(<LicencesScreen back={null} />);
    expect(document.body.textContent).toContain('open source under the MIT licence');
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });

  it('opens the notices file in the browser', () => {
    render(<LicencesScreen back={null} />);
    fireEvent.click(screen.getByRole('button', { name: /Licences of included software/ }));
    expect(opener.openUrl).toHaveBeenCalledWith(NOTICES_URL);
  });
});
