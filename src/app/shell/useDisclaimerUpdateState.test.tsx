import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DISCLAIMER_KEY, DISCLAIMER_VERSION, readDisclaimerAck } from '../../shared/disclaimer';
import { useDisclaimerUpdateState } from './useDisclaimerUpdateState';

const save = (version: number) =>
  localStorage.setItem(DISCLAIMER_KEY, JSON.stringify({ version, at: '2026-01-01T00:00:00.000Z' }));

beforeEach(() => {
  localStorage.clear();
  location.hash = '';
});
afterEach(cleanup);

describe('useDisclaimerUpdateState', () => {
  it('stays closed with the current agreement saved', () => {
    save(DISCLAIMER_VERSION);
    expect(renderHook(() => useDisclaimerUpdateState()).result.current.open).toBe(false);
  });

  it('opens once for a person with no agreement saved, and agreeing saves the current version', () => {
    const { result } = renderHook(() => useDisclaimerUpdateState());
    expect(result.current.open).toBe(true);
    act(() => result.current.agree());
    expect(readDisclaimerAck()?.version).toBe(DISCLAIMER_VERSION);
  });

  it('opens when the saved version is not the current one, and agreeing saves the current version', () => {
    save(DISCLAIMER_VERSION - 1);
    const { result } = renderHook(() => useDisclaimerUpdateState());
    expect(result.current.open).toBe(true);
    act(() => result.current.agree());
    expect(result.current.open).toBe(false);
    expect(readDisclaimerAck()?.version).toBe(DISCLAIMER_VERSION);
  });

  it('reading goes to About and does not save the agreement', () => {
    save(DISCLAIMER_VERSION - 1);
    const { result } = renderHook(() => useDisclaimerUpdateState());
    act(() => result.current.read());
    expect(location.hash).toBe('#/more/about');
    expect(result.current.open).toBe(false);
    expect(readDisclaimerAck()?.version).toBe(DISCLAIMER_VERSION - 1);
  });
});
