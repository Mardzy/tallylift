import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSpeakState } from './useSpeakState';

afterEach(cleanup);

describe('useSpeakState', () => {
  it('speaks, swallows a phone with no voice, and stops on leaving', async () => {
    const api = { speak: vi.fn().mockRejectedValue('ERR_UNAVAILABLE'), stop: vi.fn().mockResolvedValue(undefined) };
    const { result, unmount } = renderHook(() => useSpeakState(api));
    result.current.speak('Bench');
    expect(api.speak).toHaveBeenCalledWith('Bench');
    unmount();
    expect(api.stop).toHaveBeenCalled();
  });
});
