import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render as plainRender, screen } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import pkg from '../../../package.json';
import { AboutScreen } from './AboutScreen';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => true) }));
vi.mock('@tauri-apps/api/core', () => tauri);
const opener = vi.hoisted(() => ({ openUrl: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@tauri-apps/plugin-opener', () => opener);

afterEach(cleanup);

const render = (ui: React.ReactElement) =>
  plainRender(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

describe('AboutScreen', () => {
  it('has Back to its parent when it is given one', () => {
    render(<AboutScreen back="#/more" />);
    expect(screen.getByRole('heading', { level: 1, name: 'About' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more');
  });

  it('has no Back when the shell shows none', () => {
    render(<AboutScreen back={null} />);
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });

  it('shows the credits, with the inspiration opening in the system browser', () => {
    render(<AboutScreen back={null} />);
    expect(screen.getByRole('region', { name: 'Credits' })).toBeTruthy();
    const row = screen.getByRole('button', { name: /Inspired by/ });
    expect(row.getAttribute('title')).toBe('Opens in your browser');
    fireEvent.click(row);
    expect(opener.openUrl).toHaveBeenCalledWith('https://www.instagram.com/pathradecha/');
    expect(screen.getByText(/A training log that keeps your data in plain files/)).toBeTruthy();
  });

  it('opens the project issues page in the system browser from the credits', () => {
    render(<AboutScreen back={null} />);
    fireEvent.click(screen.getByRole('button', { name: /Report a problem/ }));
    expect(opener.openUrl).toHaveBeenCalledWith('https://github.com/Mardzy/tallylift/issues');
  });

  it('shows the app version from package.json', () => {
    render(<AboutScreen back={null} />);
    expect(screen.getByText(`Version ${pkg.version}`)).toBeTruthy();
  });

  it('shows the health and safety text, with the doctor and own-risk lines', () => {
    render(<AboutScreen back={null} />);
    const region = screen.getByRole('region', { name: 'Health and safety' });
    expect(region.textContent).toMatch(/Not medical or professional advice/);
    expect(region.textContent).toMatch(/Talk to a doctor first/);
    expect(region.textContent).toMatch(/at your own risk/);
    expect(region.textContent).toMatch(/Limit of liability/);
  });

  it('says what leaves the device: sync, the AI coach, and no analytics', () => {
    render(<AboutScreen back={null} />);
    const region = screen.getByRole('region', { name: 'What leaves your device' });
    expect(region.textContent).toMatch(/GitHub repository you choose/);
    expect(region.textContent).toMatch(/your own Anthropic key/);
    expect(region.textContent).toMatch(/protected key storage/);
    expect(region.textContent).toMatch(/no analytics/);
  });
});
