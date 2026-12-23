import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { withScreen, type ScreenOptions } from '../.storybook/scene/screen';
import { SCREEN_NOW } from '../.storybook/scene/clock';
import { DATA_DIR_KEY, BROWSER_DIR } from '../src/app/dataFolder';
import { DISCLAIMER_KEY } from '../src/shared/storage/disclaimerAck';
import { COACH_KEY_SLOT } from '../src/shared/testing/chatMock';

function Probe() {
  return <p>{`${new Date().toISOString().slice(0, 10)}|${location.hash}`}</p>;
}

function drawn(options?: ScreenOptions) {
  const Decorated = withScreen(options) as unknown as (
    S: () => React.ReactElement,
    c: { id: string },
  ) => React.ReactElement;
  return render(Decorated(Probe, { id: 'story' }));
}

describe('withScreen', () => {
  afterEach(() => {
    cleanup();
    history.replaceState(null, '', '#');
    localStorage.clear();
  });

  it('draws the screen inside the providers on the sample data, with the clock frozen and the route set', async () => {
    drawn({ route: 'today' });
    await waitFor(() => expect(screen.getByText(/^2026-12-11\|#\/today$/)).toBeTruthy());
    expect(new Date().getTime()).toBe(new Date(SCREEN_NOW).getTime());
    expect(localStorage.getItem(DATA_DIR_KEY)).toBe(BROWSER_DIR);
    expect(localStorage.getItem(DISCLAIMER_KEY)).toBeTruthy();
  });

  it('makes a fresh install when asked', () => {
    drawn({ freshInstall: true });
    expect(localStorage.getItem(DATA_DIR_KEY)).toBeNull();
    expect(localStorage.getItem(DISCLAIMER_KEY)).toBeNull();
  });

  it('mocks Claude with a saved key when asked, and restores the clock on unmount', () => {
    const before = Date;
    const view = drawn({ chat: { replies: [{ text: 'Hi' }] } });
    expect(localStorage.getItem(COACH_KEY_SLOT)).toBeTruthy();
    view.unmount();
    expect(localStorage.getItem(COACH_KEY_SLOT)).toBeNull();
    expect(Date).toBe(before);
  });

  it('leaves the real clock back after unmount under StrictMode', () => {
    const before = Date;
    const Decorated = withScreen() as unknown as (S: () => React.ReactElement, c: { id: string }) => React.ReactElement;
    const view = render(<StrictMode>{Decorated(Probe, { id: 'story' })}</StrictMode>);
    expect(Date).not.toBe(before);
    view.unmount();
    expect(Date).toBe(before);
  });
});
