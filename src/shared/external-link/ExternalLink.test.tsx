import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExternalLink } from './ExternalLink';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => false) }));
vi.mock('@tauri-apps/api/core', () => tauri);
const opener = vi.hoisted(() => ({ openUrl: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@tauri-apps/plugin-opener', () => opener);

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
    expect(fireEvent.click(link)).toBe(true);
    expect(opener.openUrl).not.toHaveBeenCalled();
  });
  it('opens the system browser, not the webview, in the app', () => {
    tauri.isTauri.mockReturnValue(true);
    render(<ExternalLink href="https://example.com">Go</ExternalLink>);
    expect(fireEvent.click(screen.getByRole('link', { name: 'Go' }))).toBe(false);
    expect(opener.openUrl).toHaveBeenCalledWith('https://example.com');
  });
});
