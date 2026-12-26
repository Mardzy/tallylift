import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { titleFor, useDocumentTitle } from './useDocumentTitle';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  document.title = '';
});

describe('useDocumentTitle', () => {
  it('names the app alone when no screen has a heading yet', () => {
    renderHook(() => useDocumentTitle('today'));
    expect(document.title).toBe('TallyLift');
  });

  it('puts the screen heading before the app name, and follows it as it changes', async () => {
    document.body.innerHTML = '<h1>Settings</h1>';
    const { rerender } = renderHook(({ route }) => useDocumentTitle(route), {
      initialProps: { route: 'more/settings' },
    });
    expect(document.title).toBe('Settings - TallyLift');
    await act(async () => {
      document.body.innerHTML = '<h1>Bench press</h1>';
      await Promise.resolve();
    });
    expect(document.title).toBe('Bench press - TallyLift');
    await act(async () => {
      document.body.innerHTML = '';
      await Promise.resolve();
    });
    expect(document.title).toBe('TallyLift');
    document.body.innerHTML = '<h1>Exercises</h1>';
    rerender({ route: 'exercises' });
    expect(document.title).toBe('Exercises - TallyLift');
  });

  it('keeps an odd heading as it is', () => {
    const root = document.createElement('div');
    root.innerHTML = '<h1>  <b>Day</b> &lt;1&gt;  </h1>';
    expect(titleFor(root)).toBe('Day <1> - TallyLift');
  });
});
