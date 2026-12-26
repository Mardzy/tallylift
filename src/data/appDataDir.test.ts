import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appDataDir } from './appDataDir';

const core = vi.hoisted(() => ({ invoke: vi.fn(async () => '/data/user/0/app.tallylift/files') }));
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
