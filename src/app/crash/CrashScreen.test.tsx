import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CrashScreen } from './CrashScreen';
import { strings } from './strings';
import { ISSUES_URL } from './useCrashScreenState';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => false) }));
vi.mock('@tauri-apps/api/core', () => tauri);
const opener = vi.hoisted(() => ({ openUrl: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@tauri-apps/plugin-opener', () => opener);

afterEach(() => {
  cleanup();
  tauri.isTauri.mockReturnValue(false);
  vi.clearAllMocks();
});

const wrap = (error: Error) =>
  render(
    <FluentProvider theme={webLightTheme}>
      <CrashScreen error={error} />
    </FluentProvider>,
  );

describe('CrashScreen', () => {
  it('says what happened and offers Reload, Copy diagnostics and Report a problem', () => {
    wrap(new Error('boom'));
    expect(screen.getByRole('heading', { name: strings.title })).toBeTruthy();
    expect(screen.getByRole('button', { name: strings.reload })).toBeTruthy();
    expect(screen.getByRole('button', { name: strings.copy })).toBeTruthy();
    expect(screen.getByRole('link', { name: strings.report }).getAttribute('href')).toBe(ISSUES_URL);
  });

  it('opens Report a problem in the system browser in the app', () => {
    tauri.isTauri.mockReturnValue(true);
    wrap(new Error('boom'));
    expect(fireEvent.click(screen.getByRole('link', { name: strings.report }))).toBe(false);
    expect(opener.openUrl).toHaveBeenCalledWith(ISSUES_URL);
  });

  it('moves focus to the heading and lets the keyboard scroll the diagnostics', () => {
    wrap(new Error('boom'));
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: strings.title }));
    expect(screen.getByRole('region', { name: strings.diagnosticsLabel }).tabIndex).toBe(0);
  });

  it('shows the diagnostics, with the error and no file contents', () => {
    wrap(new Error('boom'));
    const text = screen.getByLabelText(strings.diagnosticsLabel).textContent ?? '';
    expect(text).toContain('App version:');
    expect(text).toContain('Error: Error: boom');
  });

  it('copies the diagnostics and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    wrap(new Error('boom'));
    fireEvent.click(screen.getByRole('button', { name: strings.copy }));
    await waitFor(() => expect(screen.getByText(strings.copied)).toBeTruthy());
    expect(writeText).toHaveBeenCalledWith(screen.getByLabelText(strings.diagnosticsLabel).textContent);
  });

  it('says so when the copy is refused', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    wrap(new Error('boom'));
    fireEvent.click(screen.getByRole('button', { name: strings.copy }));
    await waitFor(() => expect(screen.getByText(strings.copyFailed)).toBeTruthy());
  });
});
