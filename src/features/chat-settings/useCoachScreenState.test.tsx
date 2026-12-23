import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getApiKey, setReturnTo, toCoachState, useCoachStore } from '../../shared/coach';
import { getSecretStore } from '../../shared/secrets';
import { showToast } from '../../toast';
import { strings } from './strings';
import { useCoachScreenState } from './useCoachScreenState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

beforeEach(() => {
  localStorage.clear();
  useCoachStore.setState({ ...toCoachState(null), keyStatus: 'ready', returnTo: null });
  vi.mocked(showToast).mockClear();
});

describe('useCoachScreenState', () => {
  it('is Not set up without a key', () => {
    const { result } = renderHook(() => useCoachScreenState());
    expect(result.current.hasKey).toBe(false);
    expect(result.current.statusTitle).toBe('Not set up');
  });

  it('does not say Not set up while the key is being read, or when the device could not read it', () => {
    useCoachStore.setState({ keyStatus: 'loading' });
    const { result } = renderHook(() => useCoachScreenState());
    expect(result.current.statusTitle).toBe(strings.checking);
    act(() => void useCoachStore.setState({ keyStatus: 'error' }));
    expect(result.current.statusTitle).toBe(strings.keyUnavailable);
    expect(result.current.statusText).toBe(strings.statusKeyUnavailable);
  });

  it('is Ready with the model and the last four characters of the key', () => {
    useCoachStore.setState({ apiKey: 'sk-ant-api03-x7Qa' });
    const { result } = renderHook(() => useCoachScreenState());
    expect(result.current.statusTitle).toBe('Ready');
    expect(result.current.statusText).toBe('Opus 5.5 · key ending x7Qa');
  });

  it('picks a model, ignoring one it does not know', () => {
    const { result } = renderHook(() => useCoachScreenState());
    act(() => result.current.chooseModel('claude-haiku-5-5'));
    expect(result.current.model).toBe('claude-haiku-5-5');
    act(() => result.current.chooseModel('gpt'));
    expect(result.current.model).toBe('claude-haiku-5-5');
  });

  it('keeps the key and says so when the device store cannot remove it', async () => {
    useCoachStore.setState({ apiKey: 'sk-ant-one' });
    const remove = vi.spyOn(getSecretStore(), 'remove').mockRejectedValue(new Error('locked'));
    const { result } = renderHook(() => useCoachScreenState());
    await act(async () => result.current.remove());
    await waitFor(() => expect(showToast).toHaveBeenCalledWith(strings.removeFailedToast));
    expect(getApiKey()).toBe('sk-ant-one');
    remove.mockRestore();
  });

  it('removes the key only after the confirm, with a toast', async () => {
    useCoachStore.setState({ apiKey: 'sk-ant-one' });
    const { result } = renderHook(() => useCoachScreenState());
    act(() => result.current.askRemove());
    expect(result.current.confirmOpen).toBe(true);
    act(() => result.current.cancelRemove());
    expect(getApiKey()).toBe('sk-ant-one');
    act(() => result.current.askRemove());
    await act(async () => result.current.remove());
    await waitFor(() => expect(getApiKey()).toBeNull());
    expect(result.current.confirmOpen).toBe(false);
    await waitFor(() => expect(showToast).toHaveBeenCalledWith(strings.removedToast));
  });

  it('forgets where a key started, since the person is in More now', () => {
    setReturnTo('#/today');
    renderHook(() => useCoachScreenState());
    expect(useCoachStore.getState().returnTo).toBeNull();
  });
});
