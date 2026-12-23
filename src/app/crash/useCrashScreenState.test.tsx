import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { APP_VERSION } from '../../shared/version';
import { useCrashScreenState } from './useCrashScreenState';

afterEach(() => vi.restoreAllMocks());

const error = new Error('boom');

describe('useCrashScreenState', () => {
  it('builds the diagnostics from the version, the route and the error', () => {
    window.location.hash = '#/library';
    const { result } = renderHook(() => useCrashScreenState(error));
    expect(result.current.diagnostics).toContain(`App version: ${APP_VERSION}`);
    expect(result.current.diagnostics).toContain('Route: #/library');
    expect(result.current.diagnostics).toContain('boom');
    expect(result.current.copyStatus).toBe('idle');
  });

  it('writes the diagnostics to the clipboard and reports it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { result } = renderHook(() => useCrashScreenState(error));
    act(() => result.current.copy());
    await waitFor(() => expect(result.current.copyStatus).toBe('copied'));
    expect(writeText).toHaveBeenCalledWith(result.current.diagnostics);
  });

  it('reports a copy when the Clipboard API is missing', () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    const { result } = renderHook(() => useCrashScreenState(error));
    act(() => result.current.copy());
    expect(result.current.copyStatus).toBe('failed');
  });

  it('reports a copy that throws at once', () => {
    const writeText = vi.fn(() => {
      throw new Error('not allowed');
    });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { result } = renderHook(() => useCrashScreenState(error));
    act(() => result.current.copy());
    expect(result.current.copyStatus).toBe('failed');
  });

  it('reports a refused copy', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { result } = renderHook(() => useCrashScreenState(error));
    act(() => result.current.copy());
    await waitFor(() => expect(result.current.copyStatus).toBe('failed'));
  });
});
