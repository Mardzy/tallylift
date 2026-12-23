import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSecretStore } from './createSecretStore';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => false) }));
vi.mock('@tauri-apps/api/core', () => tauri);
const plugin = vi.hoisted(() => ({
  getPasswords: vi.fn().mockResolvedValue(['from keystore']),
  setPasswords: vi.fn(),
  deletePasswords: vi.fn(),
}));
vi.mock('tauri-plugin-keyring-store-api', () => plugin);

afterEach(() => localStorage.clear());

describe('createSecretStore', () => {
  it('uses localStorage in a browser', async () => {
    const store = createSecretStore();
    await store.set('githubToken', 'ghp_one');
    expect(localStorage.length).toBe(1);
    expect(plugin.setPasswords).not.toHaveBeenCalled();
  });

  it('uses the keystore inside Tauri, and leaves localStorage alone', async () => {
    tauri.isTauri.mockReturnValue(true);
    const store = createSecretStore();
    expect(await store.get('githubToken')).toBe('from keystore');
    await store.set('githubToken', 'ghp_one');
    expect(plugin.setPasswords).toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
  });
});
