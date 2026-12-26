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
    document.body.innerHTML = '<nav><a href="#/x">x</a></nav><h1>History</h1>';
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

  it('leaves focus in a dialog, the chat or a button outside the screen', () => {
    const { rerender } = setup('<h1>Today</h1>');
    document.body.innerHTML =
      '<h1>History</h1><div role="dialog"><button>ok</button></div><aside><button>send</button></aside>';
    document.querySelector<HTMLElement>('aside button')!.focus();
    rerender({ route: 'history' });
    expect(document.activeElement?.textContent).toBe('send');
    document.querySelector<HTMLElement>('[role=dialog] button')!.focus();
    rerender({ route: 'more' });
    expect(document.activeElement?.textContent).toBe('ok');
  });

  it('stops waiting once the person moves focus themselves', async () => {
    const { rerender } = setup('<h1>Today</h1>');
    document.body.innerHTML = '<nav><a href="#/x">x</a></nav>';
    document.querySelector('a')!.focus();
    rerender({ route: 'history' });
    document.body.innerHTML = '<nav><a href="#/x">x</a><button>b</button></nav>';
    document.querySelector('button')!.focus();
    await act(async () => {
      document.body.insertAdjacentHTML('beforeend', '<h1>History</h1>');
      await Promise.resolve();
    });
    expect(document.activeElement?.textContent).toBe('b');
  });

  it('does not take focus from a field being typed in', () => {
    const { rerender } = setup('<h1>Today</h1>');
    document.body.innerHTML = '<h1>History</h1><input />';
    document.querySelector<HTMLElement>('input')!.focus();
    rerender({ route: 'history' });
    expect(document.activeElement?.tagName).toBe('INPUT');
  });
});
