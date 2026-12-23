import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SPLITS_HASH, useOpenSplits } from './useOpenSplits';
import { chatStore } from './useChatStore';

describe('useOpenSplits', () => {
  it('closes the AI coach and goes to Splits', () => {
    chatStore.getState().open();
    location.hash = '#/today';
    const { result } = renderHook(() => useOpenSplits());
    act(() => result.current());
    expect(location.hash).toBe(SPLITS_HASH);
    expect(chatStore.getState().isOpen).toBe(false);
  });
});
