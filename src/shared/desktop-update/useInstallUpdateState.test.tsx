import { describe, expect, it } from 'vitest';
import { desktopUpdaterAvailable, isLinux } from './useInstallUpdateState';

const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
const windows = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
const linux = 'Mozilla/5.0 (X11; Linux x86_64)';
const android = 'Mozilla/5.0 (Linux; Android 14)';

describe('desktopUpdaterAvailable', () => {
  it('is true only in the Tauri shell on a Mac, Windows or Linux desktop', () => {
    for (const ua of [mac, windows, linux]) {
      expect(desktopUpdaterAvailable({ __TAURI_INTERNALS__: {} }, ua)).toBe(true);
      expect(desktopUpdaterAvailable({}, ua)).toBe(false);
    }
    expect(desktopUpdaterAvailable({ __TAURI_INTERNALS__: {} }, android)).toBe(false);
  });

  it('knows Linux, which also needs the app to say it is an AppImage', () => {
    expect(isLinux(linux)).toBe(true);
    expect(isLinux(mac)).toBe(false);
    expect(isLinux(windows)).toBe(false);
    expect(isLinux(android)).toBe(false);
  });
});
