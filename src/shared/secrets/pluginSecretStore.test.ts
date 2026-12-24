import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPluginSecretStore } from './pluginSecretStore';
import { SecretStoreError } from './secretStore';

const plugin = vi.hoisted(() => ({
  getPasswords: vi.fn(),
  setPasswords: vi.fn(),
  deletePasswords: vi.fn(),
}));
vi.mock('tauri-plugin-keyring-store-api', () => plugin);

beforeEach(() => {
  vi.clearAllMocks();
  plugin.setPasswords.mockResolvedValue(undefined);
  plugin.deletePasswords.mockResolvedValue(undefined);
});

describe('plugin secret store', () => {
  it('reads one account and returns the secret', async () => {
    plugin.getPasswords.mockResolvedValue(['ghp_one']);
    expect(await createPluginSecretStore().get('githubToken')).toBe('ghp_one');
    expect(plugin.getPasswords).toHaveBeenCalledWith(['tallylift.github-token']);
  });

  it('reads a missing or empty secret as null', async () => {
    plugin.getPasswords.mockResolvedValueOnce([null]).mockResolvedValueOnce(['']);
    const store = createPluginSecretStore();
    expect(await store.get('anthropicKey')).toBeNull();
    expect(await store.get('anthropicKey')).toBeNull();
  });

  it('writes under the fixed account name', async () => {
    await createPluginSecretStore().set('anthropicKey', 'sk-two');
    expect(plugin.setPasswords).toHaveBeenCalledWith([{ account: 'tallylift.anthropic-key', secret: 'sk-two' }]);
  });

  it('deletes on remove, and on a blank value', async () => {
    const store = createPluginSecretStore();
    await store.remove('githubToken');
    await store.set('githubToken', '');
    expect(plugin.deletePasswords).toHaveBeenCalledTimes(2);
    expect(plugin.deletePasswords).toHaveBeenCalledWith(['tallylift.github-token']);
    expect(plugin.setPasswords).not.toHaveBeenCalled();
  });

  it('fails with an error that names the key but never the value or the plugin message', async () => {
    plugin.setPasswords.mockRejectedValue(new Error('keystore refused sk-secret999'));
    const error = await createPluginSecretStore()
      .set('anthropicKey', 'sk-secret999')
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SecretStoreError);
    expect((error as SecretStoreError).operation).toBe('set');
    const text = JSON.stringify({
      message: (error as Error).message,
      ...(error as object),
      cause: (error as Error).cause,
    });
    expect(text).toContain('anthropicKey');
    expect(text).not.toContain('sk-secret999');
  });

  it('marks a store that could not start as unavailable, and an ordinary failure as not', async () => {
    plugin.setPasswords.mockRejectedValueOnce('plugin initialization failed: dbus secret service init failed: x');
    plugin.setPasswords.mockRejectedValueOnce(new Error('locked'));
    const store = createPluginSecretStore();
    const first = await store.set('githubToken', 'ghp_one').catch((e: unknown) => e);
    const second = await store.set('githubToken', 'ghp_one').catch((e: unknown) => e);
    expect((first as SecretStoreError).unavailable).toBe(true);
    expect((second as SecretStoreError).unavailable).toBe(false);
    expect(JSON.stringify({ ...(first as object), m: (first as Error).message })).not.toContain('dbus');
  });

  it.each([
    'android keystore init failed: x',
    'keyring error: no storage access',
    'windows credential store init failed: x',
  ])('does not call "%s" a missing secret service', async message => {
    plugin.setPasswords.mockRejectedValueOnce(message);
    const error = await createPluginSecretStore()
      .set('githubToken', 'ghp_one')
      .catch((e: unknown) => e);
    expect((error as SecretStoreError).unavailable).toBe(false);
  });

  it('writes nothing to the console', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map(m => vi.spyOn(console, m));
    plugin.getPasswords.mockResolvedValue(['ghp_one']);
    plugin.setPasswords.mockRejectedValueOnce(new Error('x'));
    const store = createPluginSecretStore();
    await store.get('githubToken');
    await store.set('githubToken', 'ghp_one').catch(() => undefined);
    spies.forEach(spy => expect(spy).not.toHaveBeenCalled());
  });
});
