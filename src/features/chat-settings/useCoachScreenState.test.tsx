import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getApiKey, saveKey, setReturnTo, toCoachState, useCoachStore } from '../../shared/coach';
import { showToast } from '../../toast';
import { strings } from './strings';
import { useCoachScreenState } from './useCoachScreenState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

beforeEach(() => {
  localStorage.clear();
  useCoachStore.setState({ ...toCoachState(null), returnTo: null });
  vi.mocked(showToast).mockClear();
});

describe('useCoachScreenState', () => {
  it('is Not set up without a key', () => {
    const { result } = renderHook(() => useCoachScreenState());
    expect(result.current.hasKey).toBe(false);
    expect(result.current.statusTitle).toBe('Not set up');
  });

  it('is Ready with the model and the last four characters of the key', () => {
    saveKey('sk-ant-api03-x7Qa');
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

  it('removes the key only after the confirm, with a toast', () => {
    saveKey('sk-ant-one');
    const { result } = renderHook(() => useCoachScreenState());
    act(() => result.current.askRemove());
    expect(result.current.confirmOpen).toBe(true);
    act(() => result.current.cancelRemove());
    expect(getApiKey()).toBe('sk-ant-one');
    act(() => result.current.askRemove());
    act(() => result.current.remove());
    expect(getApiKey()).toBeNull();
    expect(result.current.confirmOpen).toBe(false);
    expect(showToast).toHaveBeenCalledWith(strings.removedToast);
  });

  it('forgets where a key started, since the person is in More now', () => {
    setReturnTo('#/today');
    renderHook(() => useCoachScreenState());
    expect(useCoachStore.getState().returnTo).toBeNull();
  });
});
