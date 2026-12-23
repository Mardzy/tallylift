import { afterEach, describe, expect, it, vi } from 'vitest';
import { isOpenable, openExternal } from './openExternal';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => false) }));
vi.mock('@tauri-apps/api/core', () => tauri);
const opener = vi.hoisted(() => ({ openUrl: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@tauri-apps/plugin-opener', () => opener);

afterEach(() => vi.restoreAllMocks());

describe('openExternal', () => {
  it('opens a new tab in a browser', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    await openExternal('https://example.com');
    expect(open).toHaveBeenCalledWith('https://example.com', '_blank', 'noopener,noreferrer');
    expect(opener.openUrl).not.toHaveBeenCalled();
  });
  it('hands the page to the system browser in the app', async () => {
    tauri.isTauri.mockReturnValue(true);
    const open = vi.spyOn(window, 'open');
    await openExternal('https://example.com');
    expect(opener.openUrl).toHaveBeenCalledWith('https://example.com');
    expect(open).not.toHaveBeenCalled();
    tauri.isTauri.mockReturnValue(false);
  });
  it('rejects anything but an https page, in both worlds', async () => {
    const open = vi.spyOn(window, 'open');
    await expect(openExternal('http://example.com')).rejects.toThrow();
    await expect(openExternal('javascript:alert(1)')).rejects.toThrow();
    tauri.isTauri.mockReturnValue(true);
    await expect(openExternal('file:///etc/passwd')).rejects.toThrow();
    expect(open).not.toHaveBeenCalled();
    expect(opener.openUrl).not.toHaveBeenCalled();
    tauri.isTauri.mockReturnValue(false);
  });
  it('knows an openable address', () => {
    expect(isOpenable('https://example.com/a')).toBe(true);
    expect(isOpenable('HTTPS://example.com')).toBe(true);
    expect(isOpenable('http://example.com')).toBe(false);
    expect(isOpenable('https://')).toBe(false);
  });
});
