import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { chatStore } from './useChatStore';
import { useOpenAnswerLink } from './useOpenAnswerLink';

afterEach(() => {
  chatStore.setState({ isOpen: false, opener: null });
  vi.unstubAllGlobals();
});

const openAt = (width: number) => {
  stubMatchMedia(width);
  chatStore.getState().open();
  location.hash = '#/today';
  const { result } = renderHook(() => useOpenAnswerLink());
  act(() => result.current('#/history/2026-12-16'));
};

describe('useOpenAnswerLink', () => {
  it('closes the sheet under 600 px and opens the route', () => {
    openAt(360);
    expect(location.hash).toBe('#/history/2026-12-16');
    expect(chatStore.getState().isOpen).toBe(false);
  });
  it('keeps the side panel open', () => {
    openAt(820);
    expect(location.hash).toBe('#/history/2026-12-16');
    expect(chatStore.getState().isOpen).toBe(true);
  });
});
