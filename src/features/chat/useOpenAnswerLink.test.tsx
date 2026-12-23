import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { chatStore } from './useChatStore';
import { useOpenAnswerLink } from './useOpenAnswerLink';

beforeEach(() => {
  document.body.innerHTML = '<h1>Wed 16 Dec</h1><button id="opener">AI</button>';
});

afterEach(() => {
  vi.useRealTimers();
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
  it('moves focus to the opened screen heading on a phone, not back to the opener', () => {
    vi.useFakeTimers();
    const opener = document.getElementById('opener')!;
    stubMatchMedia(360);
    chatStore.setState({ isOpen: true, opener });
    const { result } = renderHook(() => useOpenAnswerLink());
    act(() => result.current('#/history/2026-12-16'));
    act(() => void vi.advanceTimersByTime(200));
    expect(document.activeElement).toBe(document.querySelector('h1'));
    expect(chatStore.getState().opener).toBeNull();
  });
  it('leaves focus alone with a side panel', () => {
    vi.useFakeTimers();
    stubMatchMedia(820);
    chatStore.getState().open();
    const { result } = renderHook(() => useOpenAnswerLink());
    act(() => result.current('#/history/2026-12-16'));
    act(() => void vi.advanceTimersByTime(200));
    expect(document.activeElement).not.toBe(document.querySelector('h1'));
  });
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
