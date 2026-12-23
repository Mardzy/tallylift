import { afterEach, describe, expect, it } from 'vitest';
import { freezeClock, FLOW_NOW } from '../.storybook/flow/clock';
import { seedSampleData } from '../.storybook/flow/seed';
import { replay, type Step } from '../.storybook/flow/steps';
import { BROWSER_DIR, DATA_DIR_KEY, DEMO_KEY } from '../src/app/dataFolder';
import { SETTINGS_KEY, setSettings } from '../src/shared/settings';

const RealDate = Date;

describe('freezeClock', () => {
  let undo: (() => void) | undefined;
  afterEach(() => undo?.());

  it('fixes now, and leaves dates made from a value alone', () => {
    undo = freezeClock();
    expect(new Date().getTime()).toBe(new Date(FLOW_NOW).getTime());
    expect(Date.now()).toBe(new Date(FLOW_NOW).getTime());
    expect(new Date('2026-01-02T00:00:00Z').toISOString()).toBe('2026-01-02T00:00:00.000Z');
  });

  it('passes every argument of a date made from parts, a string or a number', () => {
    undo = freezeClock();
    expect(new Date(2026, 11, 14, 8, 30).getTime()).toBe(new RealDate(2026, 11, 14, 8, 30).getTime());
    expect(new Date(2026, 11, 14).getDate()).toBe(14);
    expect(new Date(0).getTime()).toBe(0);
    expect(Date.UTC(2026, 11, 14)).toBe(RealDate.UTC(2026, 11, 14));
    expect(Date.parse('2026-12-14T00:00:00Z')).toBe(RealDate.parse('2026-12-14T00:00:00Z'));
    expect(new Date().getFullYear()).toBe(2026);
    expect(new Date() instanceof RealDate).toBe(true);
  });

  it('answers a bare Date() call with the frozen time as a string', () => {
    undo = freezeClock();
    expect(Date()).toBe(new RealDate(FLOW_NOW).toString());
    expect(new Date() instanceof RealDate).toBe(true);
  });

  it('stays frozen until the last holder lets go', () => {
    const first = freezeClock();
    const second = freezeClock();
    first();
    first();
    expect(Date.now()).toBe(new RealDate(FLOW_NOW).getTime());
    second();
    expect(Date).toBe(RealDate);
  });

  it('restores the real clock', () => {
    const before = Date;
    freezeClock()();
    expect(Date).toBe(before);
  });
});

describe('seedSampleData', () => {
  it('forgets what the app saved, keeps the theme and hand settings, pins kg, and opens the browser demo', () => {
    localStorage.setItem(DEMO_KEY, '{}');
    localStorage.setItem('tallylift.date', '2026-12-01');
    setSettings({ theme: 'dark', units: 'imperial' }); // the settings store holds them, as the toolbar sets them
    localStorage.setItem('other', 'x');
    seedSampleData();
    expect(localStorage.getItem(DEMO_KEY)).toBeNull();
    expect(localStorage.getItem('tallylift.date')).toBeNull();
    const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY)!).state;
    expect(settings).toMatchObject({ theme: 'dark', units: 'metric' });
    expect(localStorage.getItem('other')).toBe('x');
    expect(localStorage.getItem(DATA_DIR_KEY)).toBe(BROWSER_DIR);
  });
});

describe('replay', () => {
  const ran: string[] = [];
  const step = (name: string, fail = false): Step => ({
    name,
    run: () => {
      ran.push(name);
      if (fail) throw new Error('boom');
    },
  });

  it('runs every step up to and including the named one', async () => {
    ran.length = 0;
    await replay(document.body, [step('a'), step('b'), step('c')], 'b');
    expect(ran).toEqual(['a', 'b']);
  });

  it('names the step that failed', async () => {
    await expect(replay(document.body, [step('a'), step('b', true)], 'b')).rejects.toThrow('Step "b" failed: boom');
  });

  it('rejects an unknown step', async () => {
    await expect(replay(document.body, [step('a')], 'z')).rejects.toThrow('no step "z"');
  });
});

describe('withChatMock', () => {
  it('installs the mock and a saved key for the story, and removes both afterwards', async () => {
    const { render } = await import('@testing-library/react');
    const { withChatMock } = await import('../.storybook/flow/withChatMock');
    const { COACH_KEY_SLOT, COACH_SETTINGS_SLOT } = await import('../src/shared/testing/chatMock');
    const before = window.fetch;
    const Decorated = withChatMock([{ text: 'Hi' }]) as unknown as (
      Story: () => null,
      context: { id: string },
    ) => React.ReactElement;
    const view = render(Decorated(() => null, { id: 'story' }));
    expect(window.fetch).not.toBe(before);
    expect(localStorage.getItem(COACH_KEY_SLOT)).toBeTruthy();
    expect(localStorage.getItem(COACH_SETTINGS_SLOT)).toBeTruthy();
    view.unmount();
    expect(window.fetch).toBe(before);
    expect(localStorage.getItem(COACH_KEY_SLOT)).toBeNull();
    expect(localStorage.getItem(COACH_SETTINGS_SLOT)).toBeNull();
  });

  it('leaves the key out when asked', async () => {
    const { render } = await import('@testing-library/react');
    const { withChatMock } = await import('../.storybook/flow/withChatMock');
    const Decorated = withChatMock([], { key: false }) as unknown as (
      Story: () => null,
      context: { id: string },
    ) => React.ReactElement;
    const view = render(Decorated(() => null, { id: 'story' }));
    expect(localStorage.getItem('tallylift.secret.tallylift.anthropic-key')).toBeNull();
    view.unmount();
  });
});

describe('withChatMock under StrictMode', () => {
  it('installs once, and puts the real fetch back after unmount', async () => {
    const { render } = await import('@testing-library/react');
    const { StrictMode } = await import('react');
    const { withChatMock } = await import('../.storybook/flow/withChatMock');
    const before = window.fetch;
    const Decorated = withChatMock([]) as unknown as (Story: () => null, context: { id: string }) => React.ReactElement;
    const view = render(<StrictMode>{Decorated(() => null, { id: 'story' })}</StrictMode>);
    expect(window.fetch).not.toBe(before);
    view.unmount();
    expect(window.fetch).toBe(before);
  });
});
