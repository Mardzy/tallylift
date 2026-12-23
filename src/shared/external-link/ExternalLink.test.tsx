import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { showToast } from '../../toast';
import { externalLinkStrings } from './strings';
import { ExternalLink } from './ExternalLink';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => false) }));
vi.mock('@tauri-apps/api/core', () => tauri);
const opener = vi.hoisted(() => ({ openUrl: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@tauri-apps/plugin-opener', () => opener);
vi.mock('../../toast', () => ({ showToast: vi.fn() }));

afterEach(() => {
  cleanup();
  tauri.isTauri.mockReturnValue(false);
  vi.clearAllMocks();
});

describe('ExternalLink', () => {
  it('is a link that opens in a new tab in a browser', () => {
    render(<ExternalLink href="https://example.com">Go</ExternalLink>);
    const link = screen.getByRole('link', { name: 'Go' });
    expect(link.getAttribute('href')).toBe('https://example.com');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('title')).toBe(externalLinkStrings.opensInBrowser);
    expect(fireEvent.click(link)).toBe(true);
    expect(opener.openUrl).not.toHaveBeenCalled();
  });
  it('opens the system browser, not the webview, in the app', () => {
    tauri.isTauri.mockReturnValue(true);
    render(<ExternalLink href="https://example.com">Go</ExternalLink>);
    expect(fireEvent.click(screen.getByRole('link', { name: 'Go' }))).toBe(false);
    expect(opener.openUrl).toHaveBeenCalledWith('https://example.com');
  });
  it('says so when the page cannot be opened', async () => {
    tauri.isTauri.mockReturnValue(true);
    opener.openUrl.mockRejectedValueOnce(new Error('denied'));
    render(<ExternalLink href="https://example.com">Go</ExternalLink>);
    fireEvent.click(screen.getByRole('link', { name: 'Go' }));
    await vi.waitFor(() => expect(showToast).toHaveBeenCalledWith(externalLinkStrings.openFailed));
  });
  it('refuses an http link with a toast and opens nothing', async () => {
    tauri.isTauri.mockReturnValue(true);
    render(<ExternalLink href="http://example.com">Go</ExternalLink>);
    fireEvent.click(screen.getByRole('link', { name: 'Go' }));
    await vi.waitFor(() => expect(showToast).toHaveBeenCalledWith(externalLinkStrings.openFailed));
    expect(opener.openUrl).not.toHaveBeenCalled();
  });
});
