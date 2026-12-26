import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toCoachState, useCoachStore } from '../../shared/coach';
import { setSettings } from '../../shared/settings';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { chatStore } from './useChatStore';
import { useChatInlineOpen, useChatSurfaceState } from './useChatSurfaceState';

beforeEach(() => setSettings({ leftHanded: false }));
afterEach(() => {
  cleanup();
  chatStore.setState({ isOpen: false, opener: null });
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('useChatSurfaceState', () => {
  it('picks the surface from the width and follows a resize', () => {
    const media = stubMatchMedia(599);
    const { result } = renderHook(() => useChatSurfaceState());
    expect(result.current.mode).toBe('sheet');
    act(() => media.setWidth(600));
    expect(result.current.mode).toBe('panel');
    act(() => media.setWidth(1440));
    expect(result.current.mode).toBe('inline');
  });

  it('hides the button once opened with no key, and not while the key is still being read', () => {
    stubMatchMedia(360);
    useCoachStore.setState({ ...toCoachState(null), keyStatus: 'loading' });
    renderHook(() => useChatSurfaceState());
    act(() => chatStore.getState().open());
    expect(useCoachStore.getState().buttonDismissed).toBe(false);
    act(() => {
      useCoachStore.setState({ keyStatus: 'ready' });
    });
    expect(useCoachStore.getState().buttonDismissed).toBe(true);
  });

  it('leaves the button alone when there is a key', () => {
    stubMatchMedia(360);
    useCoachStore.setState({ ...toCoachState({ apiKey: 'sk-ant-1' }), keyStatus: 'ready' });
    renderHook(() => useChatSurfaceState());
    act(() => chatStore.getState().open());
    expect(useCoachStore.getState().buttonDismissed).toBe(false);
  });

  it('focuses the screen heading when what opened it is gone', () => {
    vi.useFakeTimers();
    stubMatchMedia(360);
    const heading = document.body.appendChild(document.createElement('h1'));
    renderHook(() => useChatSurfaceState());
    act(() => chatStore.getState().open());
    act(() => chatStore.setState({ opener: document.createElement('button') }));
    act(() => chatStore.getState().close());
    act(() => void vi.runAllTimers());
    expect(document.activeElement).toBe(heading);
    heading.remove();
  });

  it('mirrors in left-handed mode', () => {
    stubMatchMedia(820);
    setSettings({ leftHanded: true });
    const { result } = renderHook(() => useChatSurfaceState());
    expect(result.current.mirrored).toBe(true);
  });

  it('closes from a drawer close request, and ignores an open request', () => {
    stubMatchMedia(820);
    const { result } = renderHook(() => useChatSurfaceState());
    act(() => chatStore.getState().open());
    act(() => result.current.onOpenChange(undefined, { open: true }));
    expect(result.current.isOpen).toBe(true);
    act(() => result.current.onOpenChange(undefined, { open: false }));
    expect(result.current.isOpen).toBe(false);
  });

  it('closes on Escape from anywhere, only while open', () => {
    stubMatchMedia(820);
    const { result } = renderHook(() => useChatSurfaceState());
    act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(result.current.isOpen).toBe(false);
    act(() => chatStore.getState().open());
    act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(result.current.isOpen).toBe(false);
  });

  it.each(['menu', 'dialog', 'listbox'])('leaves an Escape inside another open %s alone', role => {
    stubMatchMedia(820);
    const layer = document.createElement('div');
    layer.setAttribute('role', role);
    const item = document.createElement('button');
    layer.append(item);
    document.body.append(layer);
    const { result } = renderHook(() => useChatSurfaceState());
    act(() => chatStore.getState().open());
    act(() => void item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(result.current.isOpen).toBe(true);
    layer.remove();
  });

  it('ignores an Escape that something already handled', () => {
    stubMatchMedia(820);
    const { result } = renderHook(() => useChatSurfaceState());
    act(() => chatStore.getState().open());
    const handled = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    handled.preventDefault();
    act(() => void window.dispatchEvent(handled));
    expect(result.current.isOpen).toBe(true);
  });

  it('gives focus back to the opener after closing', () => {
    vi.useFakeTimers();
    stubMatchMedia(820);
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    renderHook(() => useChatSurfaceState());
    act(() => chatStore.getState().open());
    act(() => chatStore.getState().close());
    act(() => void vi.runAllTimers());
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('is beside the content only when open from 1440 px', () => {
    const media = stubMatchMedia(1440);
    const { result } = renderHook(() => useChatInlineOpen());
    expect(result.current).toBe(false);
    act(() => chatStore.getState().open());
    expect(result.current).toBe(true);
    act(() => media.setWidth(1439));
    expect(result.current).toBe(false);
  });
});
