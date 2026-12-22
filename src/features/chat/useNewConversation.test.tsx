import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AgentLoop } from '../../../lib/agent/loop';
import { useNewConversation } from './useNewConversation';

describe('useNewConversation', () => {
  it('drops the old conversation: aborts the turn, resets the loop and clears what the screen shows', () => {
    const controller = new AbortController();
    const reset = vi.fn();
    const refs = {
      generationRef: { current: 3 },
      abortRef: { current: controller as AbortController | null },
      loopRef: { current: { reset } as unknown as AgentLoop | null },
    };
    const setItems = vi.fn();
    const setStatus = vi.fn();
    const setDraft = vi.fn();
    const { result } = renderHook(() => useNewConversation({ ...refs, setItems, setStatus, setDraft }));
    result.current();
    expect(refs.generationRef.current).toBe(4);
    expect(controller.signal.aborted).toBe(true);
    expect(refs.abortRef.current).toBeNull();
    expect(reset).toHaveBeenCalled();
    expect(refs.loopRef.current).toBeNull();
    expect(setItems).toHaveBeenCalledWith([]);
    expect(setStatus).toHaveBeenCalledWith('idle');
    expect(setDraft).toHaveBeenCalledWith('');
  });
});
