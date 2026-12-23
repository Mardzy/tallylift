import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSettings } from '../../../shared/settings';
import { LicencesScreen } from './LicencesScreen';
import type { Notices } from './types';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => true) }));
vi.mock('@tauri-apps/api/core', () => tauri);
const opener = vi.hoisted(() => ({ openUrl: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@tauri-apps/plugin-opener', () => opener);

afterEach(() => {
  cleanup();
  setSettings({ leftHanded: false });
});

const fixture: Notices = {
  notices: [
    {
      licence: 'MIT',
      text: 'MIT License\n\nCopyright (c) Example Authors',
      packages: [
        { name: 'alpha', version: '1.0.0' },
        { name: 'beta', version: '2.1.0' },
      ],
    },
    { licence: 'OFL-1.1', text: 'SIL Open Font License', packages: [{ name: 'font', version: '5.0.0' }] },
  ],
  withoutFile: [{ name: 'gamma', version: '3.0.0', licence: 'MIT', homepage: 'https://example.com/gamma' }],
};

describe('LicencesScreen', () => {
  it('has a title and Back to About', () => {
    render(<LicencesScreen back="#/more/about" notices={fixture} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Open-source licences' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('#/more/about');
  });

  it('shows one headed group per licence text, with its packages and full text', () => {
    render(<LicencesScreen back={null} notices={fixture} />);
    const mit = screen.getByRole('heading', { name: 'MIT, 2 packages' }).parentElement!;
    expect(mit.textContent).toContain('alpha 1.0.0, beta 2.1.0');
    expect(mit.textContent).toContain('Copyright (c) Example Authors');
    expect(screen.getByRole('heading', { level: 2, name: 'OFL-1.1, 1 package' })).toBeTruthy();
  });

  it('lists packages without a licence file, opening their project page in the browser', () => {
    render(<LicencesScreen back={null} notices={fixture} />);
    const region = screen.getByRole('region', { name: 'Licence files not shipped in the package' });
    expect(region.textContent).toContain('gamma 3.0.0');
    fireEvent.click(screen.getByRole('button', { name: /gamma/ }));
    expect(opener.openUrl).toHaveBeenCalledWith('https://example.com/gamma');
  });

  it('leaves out the missing-file section when every package has a file', () => {
    render(<LicencesScreen back={null} notices={{ ...fixture, withoutFile: [] }} />);
    expect(screen.queryByRole('region', { name: 'Licence files not shipped in the package' })).toBeNull();
  });

  it('shows the generated notices by default, including React and the Barlow font licence', () => {
    render(<LicencesScreen back={null} />);
    expect(screen.getByText(/react 19/)).toBeTruthy();
    expect(document.body.textContent).toContain('SIL OPEN FONT LICENSE');
  });
});
