import { afterEach, describe, expect, it } from 'vitest';
import { freezeClock, FLOW_NOW } from '../.storybook/flow/clock';
import { seedSampleData } from '../.storybook/flow/seed';
import { replay, type Step } from '../.storybook/flow/steps';
import { BROWSER_DIR, DATA_DIR_KEY, DEMO_KEY } from '../src/app/dataFolder';
import { SETTINGS_KEY } from '../src/shared/settings';

describe('freezeClock', () => {
  let undo: (() => void) | undefined;
  afterEach(() => undo?.());

  it('fixes now, and leaves dates made from a value alone', () => {
    undo = freezeClock();
    expect(new Date().getTime()).toBe(new Date(FLOW_NOW).getTime());
    expect(Date.now()).toBe(new Date(FLOW_NOW).getTime());
    expect(new Date('2026-01-02T00:00:00Z').toISOString()).toBe('2026-01-02T00:00:00.000Z');
  });

  it('restores the real clock', () => {
    const before = Date;
    freezeClock()();
    expect(Date).toBe(before);
  });
});

describe('seedSampleData', () => {
  it('forgets what the app saved, keeps the settings, and opens the browser demo', () => {
    localStorage.setItem(DEMO_KEY, '{}');
    localStorage.setItem('tallylift.date', '2026-12-01');
    localStorage.setItem(SETTINGS_KEY, '{"theme":"dark"}');
    localStorage.setItem('other', 'x');
    seedSampleData();
    expect(localStorage.getItem(DEMO_KEY)).toBeNull();
    expect(localStorage.getItem('tallylift.date')).toBeNull();
    expect(localStorage.getItem(SETTINGS_KEY)).toBe('{"theme":"dark"}');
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
