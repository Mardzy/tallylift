import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatClientError, checkApiKey } from '../../../lib/agent/client';
import { getApiKey, OPEN_COACH_EVENT, setReturnTo, toCoachState, useCoachStore } from '../../shared/coach';
import { getSecretStore, SecretStoreError } from '../../shared/secrets';
import { strings } from './strings';
import { useKeyScreenState } from './useKeyScreenState';

vi.mock('../../../lib/agent/client', async importOriginal => ({
  ...(await importOriginal<typeof import('../../../lib/agent/client')>()),
  checkApiKey: vi.fn(),
}));
vi.mock('../../toast', () => ({ showToast: vi.fn() }));
const check = vi.mocked(checkApiKey);

beforeEach(() => {
  localStorage.clear();
  useCoachStore.setState({ ...toCoachState(null), keyStatus: 'ready', returnTo: null });
  check.mockReset();
  location.hash = '#/more/coach/key';
});

const typeAndSubmit = async (key: string) => {
  const hook = renderHook(() => useKeyScreenState());
  act(() => hook.result.current.change(key));
  await act(async () => hook.result.current.submit());
  return hook;
};

describe('useKeyScreenState', () => {
  it('ignores an older check that lands while mounted, then saves the latest', async () => {
    const resolvers: (() => void)[] = [];
    check.mockImplementation(() => new Promise<void>(r => resolvers.push(r)));
    const hook = renderHook(() => useKeyScreenState());
    act(() => hook.result.current.change('sk-ant-one'));
    act(() => hook.result.current.submit());
    act(() => hook.result.current.change('sk-ant-two'));
    act(() => hook.result.current.submit());
    await act(async () => resolvers[0]!());
    expect(getApiKey()).toBeNull();
    await act(async () => resolvers[1]!());
    expect(getApiKey()).toBe('sk-ant-two');
  });

  it('lets only the latest check save: a resubmitted first check is aborted', async () => {
    const resolvers: (() => void)[] = [];
    const signals: (AbortSignal | undefined)[] = [];
    check.mockImplementation((_options, s) => {
      signals.push(s);
      return new Promise<void>(r => resolvers.push(r));
    });
    const hook = renderHook(() => useKeyScreenState());
    act(() => hook.result.current.change('sk-ant-one'));
    act(() => hook.result.current.submit());
    act(() => hook.result.current.change('sk-ant-two'));
    act(() => hook.result.current.submit());
    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);
    hook.unmount();
    await act(async () => resolvers.forEach(resolve => resolve()));
    expect(getApiKey()).toBeNull();
    expect(location.hash).toBe('#/more/coach/key');
  });

  it('saves nothing and stays put when the screen is left while checking', async () => {
    let resolve!: () => void;
    let signal: AbortSignal | undefined;
    check.mockImplementation((_options, s) => {
      signal = s;
      return new Promise<void>(r => (resolve = r));
    });
    const hook = renderHook(() => useKeyScreenState());
    act(() => hook.result.current.change('sk-ant-late'));
    act(() => hook.result.current.submit());
    expect(hook.result.current.status).toBe('checking');
    hook.unmount();
    expect(signal?.aborted).toBe(true);
    await act(async () => resolve());
    expect(getApiKey()).toBeNull();
    expect(location.hash).toBe('#/more/coach/key');
  });

  it('cannot submit a blank key', () => {
    const { result } = renderHook(() => useKeyScreenState());
    expect(result.current.canSubmit).toBe(false);
    act(() => result.current.change('  '));
    expect(result.current.canSubmit).toBe(false);
  });

  it('checks the trimmed key, saves it once accepted and goes to AI coach settings', async () => {
    check.mockResolvedValue(undefined);
    await typeAndSubmit(' sk-ant-good ');
    expect(check).toHaveBeenCalledWith({ apiKey: 'sk-ant-good' }, expect.any(AbortSignal));
    expect(getApiKey()).toBe('sk-ant-good');
    expect(location.hash).toBe('#/more/coach');
  });

  it('returns to the screen the person started from, once', async () => {
    check.mockResolvedValue(undefined);
    setReturnTo('#/today');
    await typeAndSubmit('sk-ant-good');
    expect(location.hash).toBe('#/today');
    expect(useCoachStore.getState().returnTo).toBeNull();
  });

  it('opens the AI coach again on return when the key setup started in the chat, and not otherwise', async () => {
    check.mockResolvedValue(undefined);
    const opened = vi.fn();
    window.addEventListener(OPEN_COACH_EVENT, opened);
    setReturnTo('#/today');
    await typeAndSubmit('sk-ant-good');
    expect(opened).not.toHaveBeenCalled();
    setReturnTo('#/today', { reopenChat: true });
    await typeAndSubmit('sk-ant-good');
    expect(opened).toHaveBeenCalledTimes(1);
    expect(useCoachStore.getState().reopenChat).toBe(false);
    window.removeEventListener(OPEN_COACH_EVENT, opened);
  });

  it('says so, and does not leave, when a good key could not be saved on the device', async () => {
    check.mockResolvedValue(undefined);
    const set = vi.spyOn(getSecretStore(), 'set').mockRejectedValue(new Error('locked'));
    const { result } = await typeAndSubmit('sk-ant-good');
    await waitFor(() => expect(result.current.status).toBe('save_failed'));
    expect(result.current.error).toBe(strings.saveFailed);
    expect(getApiKey()).toBeNull();
    set.mockRestore();
  });

  it('says the computer has no secret service when the store is unavailable', async () => {
    check.mockResolvedValue(undefined);
    const set = vi.spyOn(getSecretStore(), 'set').mockRejectedValue(new SecretStoreError('set', 'anthropicKey', true));
    const { result } = await typeAndSubmit('sk-ant-good');
    await waitFor(() => expect(result.current.status).toBe('no_secret_service'));
    expect(result.current.error).toBe(strings.noSecretService);
    expect(getApiKey()).toBeNull();
    set.mockRestore();
  });

  it('says Replace when a key is already saved', async () => {
    useCoachStore.setState({ apiKey: 'sk-ant-old' });
    check.mockResolvedValue(undefined);
    const { result } = await typeAndSubmit('sk-ant-new');
    expect(result.current.replacing).toBe(true);
    expect(getApiKey()).toBe('sk-ant-new');
  });

  it.each([
    ['bad_key', 'bad_key', /didn't accept/],
    ['offline', 'offline', /Couldn't reach Anthropic/],
    ['overloaded', 'other', /Couldn't check the key just now/],
  ] as const)('a %s check saves nothing and shows its message', async (code, status, message) => {
    check.mockRejectedValue(new ChatClientError(code));
    const { result } = await typeAndSubmit('sk-ant-nope');
    expect(result.current.status).toBe(status);
    expect(result.current.error).toMatch(message);
    expect(getApiKey()).toBeNull();
    expect(location.hash).toBe('#/more/coach/key');
  });

  it.each(['ghp_FAKE_NOT_REAL', 'sk-proj-abc', 'SK-ANT-x'])(
    'a key that does not start with sk-ant- (%s) is refused locally: nothing is sent or saved',
    async bad => {
      const { result } = await typeAndSubmit(bad);
      expect(check).not.toHaveBeenCalled();
      expect(result.current.status).toBe('wrong_format');
      expect(result.current.error).toBe(strings.wrongKeyFormat);
      expect(result.current.error).not.toContain(bad);
      expect(getApiKey()).toBeNull();
    },
  );

  it('trims whitespace around a key, so a padded sk-ant- key is checked and saved trimmed', async () => {
    check.mockResolvedValue(undefined);
    await typeAndSubmit('  sk-ant-padded\n');
    expect(check).toHaveBeenCalledWith({ apiKey: 'sk-ant-padded' }, expect.anything());
    expect(getApiKey()).toBe('sk-ant-padded');
  });

  it('refuses a padded key that still lacks the prefix', async () => {
    const { result } = await typeAndSubmit('  ghp_FAKE \n');
    expect(check).not.toHaveBeenCalled();
    expect(result.current.status).toBe('wrong_format');
  });

  it('clears the message when the person edits the key', async () => {
    check.mockRejectedValue(new ChatClientError('bad_key'));
    const { result } = await typeAndSubmit('sk-ant-nope');
    act(() => result.current.change('sk-ant-nope2'));
    expect(result.current.error).toBeNull();
  });

  it('does not check twice while a check runs', () => {
    check.mockReturnValue(new Promise(() => undefined));
    const { result } = renderHook(() => useKeyScreenState());
    act(() => result.current.change('sk-ant-x'));
    act(() => result.current.submit());
    expect(result.current.status).toBe('checking');
    act(() => result.current.submit());
    expect(check).toHaveBeenCalledTimes(1);
  });
});
