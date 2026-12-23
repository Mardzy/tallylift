import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBrowserSecretStore } from './browserSecretStore';
import { SecretStoreError } from './secretStore';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('browser secret store', () => {
  it('reads nothing for a secret never saved', async () => {
    expect(await createBrowserSecretStore().get('githubToken')).toBeNull();
  });

  it('round-trips, keeps secrets apart, and removes', async () => {
    const store = createBrowserSecretStore();
    await store.set('githubToken', 'ghp_one');
    await store.set('anthropicKey', 'sk-two');
    expect(await store.get('githubToken')).toBe('ghp_one');
    expect(await store.get('anthropicKey')).toBe('sk-two');
    await store.remove('githubToken');
    expect(await store.get('githubToken')).toBeNull();
    expect(await store.get('anthropicKey')).toBe('sk-two');
    await expect(store.remove('githubToken')).resolves.toBeUndefined();
  });

  it('treats a blank value as removing', async () => {
    const store = createBrowserSecretStore();
    await store.set('githubToken', 'ghp_one');
    await store.set('githubToken', '');
    expect(await store.get('githubToken')).toBeNull();
  });

  it('fails with an error that names the key but never the value', async () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded for ghp_secret123');
    });
    const error = await createBrowserSecretStore()
      .set('githubToken', 'ghp_secret123')
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SecretStoreError);
    const text = JSON.stringify({
      message: (error as Error).message,
      ...(error as object),
      cause: (error as Error).cause,
    });
    expect(text).toContain('githubToken');
    expect(text).not.toContain('ghp_secret123');
  });
});
