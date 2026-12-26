// The shell's state against the browser demo's sample data, in memory (no mocks): which navigation each width gets,
// what stays highlighted, and where Back goes.
import { QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { useCoachStore } from '../../shared/coach';
import { setSettings } from '../../shared/settings';
import { BROWSER_DIR } from '../dataFolder';
import { createQueryClient } from '../queryClient';
import { StoreProvider } from '../StoreProvider';
import { useShellState } from './useShellState';
import { useDataFolderStore } from '../../shared/storage/useDataFolderStore';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={createQueryClient()}>
    <StoreProvider>{children}</StoreProvider>
  </QueryClientProvider>
);

const shellAt = (hash: string, width = 360) => {
  location.hash = hash;
  const screen = stubMatchMedia(width);
  return { screen, ...renderHook(() => useShellState(), { wrapper }) };
};

beforeEach(() => {
  localStorage.clear();
  useDataFolderStore.setState({ dir: BROWSER_DIR, demoFiles: null });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  setSettings({ leftHanded: false });
});

describe('useShellState', () => {
  it('scrolls back to the top when the route changes', () => {
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    shellAt('#/today');
    scrollTo.mockClear();
    act(() => {
      history.replaceState({}, '', '#/history'); // a link: an entry the guard has not numbered
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("drops the AI coach's button once it is hidden with no key, and brings it back with one", () => {
    const { result } = shellAt('#/today');
    expect(result.current.coachButton).toBe(true);
    act(() => {
      useCoachStore.setState({ buttonDismissed: true });
    });
    expect(result.current.coachButton).toBe(false);
    act(() => {
      useCoachStore.setState({ apiKey: 'sk-ant-1' });
    });
    expect(result.current.coachButton).toBe(true);
    act(() => {
      useCoachStore.setState({ apiKey: null, buttonDismissed: false });
    });
  });

  it('leaves the scroll alone on Back or Forward to an entry already visited', () => {
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    shellAt('#/today');
    act(() => {
      history.replaceState({}, '', '#/history');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    // The entry the guard numbered when it was first visited, the way a traversal arrives.
    history.replaceState({ tallyliftHistoryIndex: 0 }, '', '#/today');
    scrollTo.mockClear();
    act(() => {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('returns a list to where it was left through the Back link of the screen opened from it', () => {
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    shellAt('#/exercises');
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: 4942, configurable: true });
      window.dispatchEvent(new Event('scroll'));
      history.replaceState({}, '', '#/exercises/bench'); // a link to an exercise
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
    act(() => {
      history.replaceState({}, '', '#/exercises'); // the title bar's Back is a link too
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(scrollTo).toHaveBeenLastCalledWith(0, 4942);
  });

  it('picks the bar, the rail or the sidebar by width, and follows a resize', () => {
    const { result, screen } = shellAt('#/today', 360);
    expect(result.current.layout).toBe('bar');
    act(() => screen.setWidth(820));
    expect(result.current.layout).toBe('rail');
    act(() => screen.setWidth(1280));
    expect(result.current.layout).toBe('sidebar');
  });

  it('highlights the destination of the open screen: Train, Results, or More for everything under it', () => {
    expect(shellAt('#/today').result.current.tab).toBe('today');
    expect(shellAt('#/history/2026-12-08').result.current.tab).toBe('history');
    expect(shellAt('#/splits/Pull%20A').result.current.tab).toBe('more');
  });

  it('keeps Train highlighted on an exercise opened from Train below 1024 px, but only Exercises from 1024 px', () => {
    const bar = shellAt('#/today', 360);
    act(() => {
      location.hash = '#/exercises/bench';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(bar.result.current.currentMore).toEqual(['exercises']);
    expect(bar.result.current.tab).toBe('today');
    cleanup();
    const sidebar = shellAt('#/today', 1280);
    act(() => {
      location.hash = '#/exercises/bench';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(sidebar.result.current.tab).toBe('more');
    expect(sidebar.result.current.currentMore).toEqual(['exercises']);
  });

  it('knows the More item a screen belongs to', () => {
    expect(shellAt('#/profile/quick-add').result.current.currentMore).toEqual(['quickAdd']);
    expect(shellAt('#/splits/Pull%20A/edit').result.current.currentMore).toEqual(['splits']);
    expect(shellAt('#/today').result.current.currentMore).toEqual([]);
  });

  it('goes up for Back, and has none on Train, Results and More', () => {
    expect(shellAt('#/splits/Pull%20A/edit').result.current.back).toBe('#/splits/Pull%20A');
    expect(shellAt('#/more/settings').result.current.back).toBe('#/more');
    expect(shellAt('#/today').result.current.back).toBeNull();
    expect(shellAt('#/history').result.current.back).toBeNull();
    expect(shellAt('#/more').result.current.back).toBeNull();
  });

  it('has no Back on a sidebar item from 1024 px', () => {
    expect(shellAt('#/splits', 1280).result.current.back).toBeNull();
    expect(shellAt('#/splits/Pull%20A', 1280).result.current.back).toBe('#/splits');
  });

  it('sends #/more to Profile from 1024 px, and leaves it alone below', () => {
    shellAt('#/more', 820);
    expect(location.hash).toBe('#/more');
    shellAt('#/more', 1280);
    expect(location.hash).toBe('#/profile');
  });

  it('paints nothing for #/more from 1024 px, where it only redirects, and shows it below', () => {
    expect(shellAt('#/more', 1280).result.current.leaving).toBe(true);
    expect(shellAt('#/more', 820).result.current.leaving).toBe(false);
    expect(shellAt('#/profile', 1280).result.current.leaving).toBe(false);
  });

  it('mirrors in left-handed mode', () => {
    const { result } = shellAt('#/today');
    expect(result.current.leftHanded).toBe(false);
    act(() => setSettings({ leftHanded: true }));
    expect(result.current.leftHanded).toBe(true);
  });

  it('hands the open screen the data folder, its store and the params of the route', () => {
    const { result } = shellAt('#/splits/Pull%20A');
    const { context, entry, github } = result.current.screen;
    expect(entry.path).toBe('splits/:session');
    expect(context.params).toEqual({ session: 'Pull A' });
    expect(context.dir).toBe(BROWSER_DIR);
    expect(context.back).toBe('#/splits');
    expect(github).toBe(false);
  });
});
