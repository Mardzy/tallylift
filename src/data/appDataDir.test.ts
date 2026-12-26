import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appDataDir, isAppDataDir } from './appDataDir';

const core = vi.hoisted(() => ({
  isTauri: vi.fn(() => true),
  invoke: vi.fn(async () => '/data/user/0/app.tallylift/files'),
}));
vi.mock('@tauri-apps/api/core', () => core);
vi.mock('@tauri-apps/api/path', () => {
  throw new Error('the path plugin holds the plugin-store lock on Android (#830)');
});

beforeEach(() => vi.clearAllMocks());

describe('appDataDir', () => {
  it("asks the app's own command, never the path plugin", async () => {
    expect(await appDataDir()).toBe('/data/user/0/app.tallylift/files');
    expect(core.invoke).toHaveBeenCalledWith('app_data_dir');
  });
});

describe('isAppDataDir', () => {
  it("is true for the app's own folder only", async () => {
    await expect(isAppDataDir('/data/user/0/app.tallylift/files')).resolves.toBe(true);
    await expect(isAppDataDir('/home/sam/training')).resolves.toBe(false);
    await expect(isAppDataDir('github:sam/log#main')).resolves.toBe(false);
  });

  it('is false in the browser demo, without asking the shell', async () => {
    core.isTauri.mockReturnValueOnce(false);
    await expect(isAppDataDir('demo')).resolves.toBe(false);
    expect(core.invoke).not.toHaveBeenCalled();
  });
});
