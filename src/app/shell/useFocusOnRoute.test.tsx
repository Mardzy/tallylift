import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFocusOnRoute } from './useFocusOnRoute';

vi.mock('../../shared/forms/historyGuard', () => ({ lastMoveWasTraversal: vi.fn(() => false) }));
import { lastMoveWasTraversal } from '../../shared/forms/historyGuard';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  vi.mocked(lastMoveWasTraversal).mockReturnValue(false);
});

const setup = (html: string) => {
  document.body.innerHTML = html;
  return renderHook(({ route }) => useFocusOnRoute(route), { initialProps: { route: 'today' } });
};

describe('useFocusOnRoute', () => {
  it('leaves focus alone on the first load', () => {
    setup('<h1>Today</h1>');
    expect(document.activeElement).toBe(document.body);
  });

  it('moves focus to the h1 after a navigation', () => {
    const { rerender } = setup('<h1>Today</h1>');
    document.body.innerHTML = '<a href="#/x">x</a><h1>History</h1>';
    document.querySelector('a')!.focus();
    rerender({ route: 'history' });
    expect(document.activeElement?.textContent).toBe('History');
    expect(document.activeElement?.getAttribute('tabindex')).toBe('-1');
  });

  it('waits for an h1 that is drawn after the data loads', async () => {
    const { rerender } = setup('<h1>Today</h1>');
    document.body.innerHTML = '';
    rerender({ route: 'history' });
    await act(async () => {
      document.body.innerHTML = '<h1>History</h1>';
      await Promise.resolve();
    });
    expect(document.activeElement?.textContent).toBe('History');
  });

  it('does not move focus on Back or Forward', () => {
    const { rerender } = setup('<h1>Today</h1>');
    vi.mocked(lastMoveWasTraversal).mockReturnValue(true);
    document.body.innerHTML = '<h1>History</h1>';
    rerender({ route: 'history' });
    expect(document.activeElement).toBe(document.body);
  });

  it('does not take focus from a field being typed in', () => {
    const { rerender } = setup('<h1>Today</h1>');
    document.body.innerHTML = '<h1>History</h1><input />';
    document.querySelector('input')!.focus();
    rerender({ route: 'history' });
    expect(document.activeElement?.tagName).toBe('INPUT');
  });
});
