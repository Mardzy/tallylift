import { describe, expect, it } from 'vitest';
import { desktopUpdaterAvailable } from './useInstallUpdateState';

const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';

describe('desktopUpdaterAvailable', () => {
  it('is true only in the Tauri shell on a Mac', () => {
    expect(desktopUpdaterAvailable({ __TAURI_INTERNALS__: {} }, mac)).toBe(true);
    expect(desktopUpdaterAvailable({}, mac)).toBe(false);
    expect(desktopUpdaterAvailable({ __TAURI_INTERNALS__: {} }, 'Mozilla/5.0 (Linux; Android 14)')).toBe(false);
  });
});
