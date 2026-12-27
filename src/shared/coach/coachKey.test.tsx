import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_MODEL } from '../../../lib/agent/client';
import { getSecretStore } from '../secrets';
import { KEY_LOAD_TIMEOUT_MS, loadCoachKey, removeKey, saveKey } from './coachKey';
import { COACH_KEY, getApiKey, keepLegacyKey, toCoachState, useCoachStore } from './useCoachStore';

beforeEach(async () => {
  localStorage.clear();
  keepLegacyKey(true);
  useCoachStore.setState({ ...toCoachState(null), keyStatus: 'loading', returnTo: null });
  await getSecretStore().remove('anthropicKey');
});

describe('the coach key', () => {
  it('reads the key from the secret store, not from the coach settings', async () => {
    await getSecretStore().set('anthropicKey', 'sk-ant-kept');
    localStorage.setItem(COACH_KEY, JSON.stringify({ state: { model: 'bad' }, version: 1 }));
    await useCoachStore.persist.rehydrate();
    expect(getApiKey()).toBeNull();
    await loadCoachKey();
    expect(getApiKey()).toBe('sk-ant-kept');
    expect(useCoachStore.getState()).toMatchObject({ keyStatus: 'ready', model: DEFAULT_MODEL });
  });

  it('moves a key an older build left in the coach settings into the secret store and removes it there', async () => {
    localStorage.setItem(
      COACH_KEY,
      JSON.stringify({ state: { apiKey: 'sk-ant-old', model: 'claude-haiku-5-5', aboutSeen: true }, version: 1 }),
    );
    await useCoachStore.persist.rehydrate();
    expect(getApiKey()).toBeNull();
    await loadCoachKey();
    expect(getApiKey()).toBe('sk-ant-old');
    expect(await getSecretStore().get('anthropicKey')).toBe('sk-ant-old');
    expect(localStorage.getItem(COACH_KEY)).not.toContain('sk-ant-old');
    expect(JSON.parse(localStorage.getItem(COACH_KEY)!).state).toEqual({
      model: 'claude-haiku-5-5',
      aboutSeen: true,
      buttonDismissed: false,
      spend: { months: {}, since: null },
    });
  });

  it('prefers a key already in the secret store over an old one', async () => {
    await getSecretStore().set('anthropicKey', 'sk-ant-new');
    localStorage.setItem(COACH_KEY, JSON.stringify({ state: { apiKey: 'sk-ant-old' }, version: 1 }));
    await loadCoachKey();
    expect(getApiKey()).toBe('sk-ant-new');
    expect(localStorage.getItem(COACH_KEY)).not.toContain('sk-ant-old');
  });

  it('deletes the key from the secret store when it is removed', async () => {
    await saveKey('sk-ant-one');
    await removeKey();
    expect(await getSecretStore().get('anthropicKey')).toBeNull();
    // Removing the key also hides the AI coach's button.
    expect(useCoachStore.getState().buttonDismissed).toBe(true);
  });

  it('brings the button back with a saved key, so a later keystore failure does not hide it', async () => {
    useCoachStore.setState({ buttonDismissed: true });
    await saveKey('sk-ant-one');
    expect(useCoachStore.getState().buttonDismissed).toBe(false);
    useCoachStore.setState({ buttonDismissed: true });
    await loadCoachKey();
    expect(useCoachStore.getState().buttonDismissed).toBe(false);
  });

  it('keeps an old key in localStorage through other changes until it has moved', async () => {
    localStorage.setItem(COACH_KEY, JSON.stringify({ state: { apiKey: 'sk-ant-old' }, version: 1 }));
    useCoachStore.setState({ aboutSeen: true });
    expect(localStorage.getItem(COACH_KEY)).toContain('sk-ant-old');
    await loadCoachKey();
    useCoachStore.setState({ aboutSeen: false });
    expect(localStorage.getItem(COACH_KEY)).not.toContain('sk-ant-old');
  });

  it('leaves an old key where it was, and says so, when the secret store fails', async () => {
    localStorage.setItem(COACH_KEY, JSON.stringify({ state: { apiKey: 'sk-ant-old' }, version: 1 }));
    const get = vi.spyOn(getSecretStore(), 'get').mockRejectedValue(new Error('locked'));
    await loadCoachKey();
    get.mockRestore();
    expect(useCoachStore.getState().keyStatus).toBe('error');
    expect(localStorage.getItem(COACH_KEY)).toContain('sk-ant-old');
  });

  it('does not bring an old copy back after a remove, even when the first load failed', async () => {
    localStorage.setItem(COACH_KEY, JSON.stringify({ state: { apiKey: 'sk-ant-old' }, version: 1 }));
    const get = vi.spyOn(getSecretStore(), 'get').mockRejectedValueOnce(new Error('locked'));
    await loadCoachKey();
    expect(useCoachStore.getState().keyStatus).toBe('error');
    await removeKey();
    get.mockRestore();
    expect(localStorage.getItem(COACH_KEY)).not.toContain('sk-ant-old');
  });

  it('says error after the timeout, and a late answer does not undo a key saved meanwhile', async () => {
    vi.useFakeTimers();
    try {
      let answer: (value: string | null) => void = vi.fn();
      const get = vi.spyOn(getSecretStore(), 'get').mockReturnValueOnce(new Promise(r => (answer = r)));
      const loading = loadCoachKey();
      await vi.advanceTimersByTimeAsync(KEY_LOAD_TIMEOUT_MS);
      expect(useCoachStore.getState().keyStatus).toBe('error');
      await saveKey('sk-ant-new');
      answer('sk-ant-stale');
      await loading;
      get.mockRestore();
      expect(getApiKey()).toBe('sk-ant-new');
    } finally {
      vi.useRealTimers();
    }
  });

  it('lets a late answer land when nothing changed meanwhile', async () => {
    vi.useFakeTimers();
    try {
      let answer: (value: string | null) => void = vi.fn();
      const get = vi.spyOn(getSecretStore(), 'get').mockReturnValueOnce(new Promise(r => (answer = r)));
      const loading = loadCoachKey();
      await vi.advanceTimersByTimeAsync(KEY_LOAD_TIMEOUT_MS);
      answer('sk-ant-late');
      await loading;
      get.mockRestore();
      expect(useCoachStore.getState()).toMatchObject({ apiKey: 'sk-ant-late', keyStatus: 'ready' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('says error, not loading, when a save fails while the first read is still pending', async () => {
    vi.spyOn(getSecretStore(), 'get').mockReturnValueOnce(new Promise(vi.fn()));
    void loadCoachKey();
    const set = vi.spyOn(getSecretStore(), 'set').mockRejectedValueOnce(new Error('locked'));
    await expect(saveKey('sk-ant-new')).rejects.toThrow();
    set.mockRestore();
    expect(useCoachStore.getState().keyStatus).toBe('error');
  });

  it('keeps what the person did when it comes in while the migration write is in flight', async () => {
    localStorage.setItem(COACH_KEY, JSON.stringify({ state: { apiKey: 'sk-ant-old' }, version: 1 }));
    const store = getSecretStore();
    const realSet = store.set.bind(store);
    let land: () => void = vi.fn();
    const set = vi
      .spyOn(store, 'set')
      .mockImplementationOnce(
        (key, value) => new Promise(r => (land = () => void realSet(key, value).then(() => r()))),
      );
    const loading = loadCoachKey();
    await vi.waitFor(() => expect(set).toHaveBeenCalled());
    await removeKey();
    land();
    await loading;
    set.mockRestore();
    expect(await store.get('anthropicKey')).toBeNull();
    expect(getApiKey()).toBeNull();
  });
});
