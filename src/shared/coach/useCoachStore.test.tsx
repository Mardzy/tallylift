import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_MODEL } from '../../../lib/agent/client';
import {
  COACH_KEY,
  getApiKey,
  keyEnding,
  markAboutSeen,
  removeKey,
  saveKey,
  setModel,
  setReturnTo,
  toCoachState,
  useCoachStore,
} from './useCoachStore';

beforeEach(() => {
  localStorage.clear();
  useCoachStore.setState({ ...toCoachState(null), returnTo: null });
});

describe('toCoachState', () => {
  it('defaults to no key, the default model and About unread', () => {
    expect(toCoachState(null)).toEqual({ apiKey: null, model: DEFAULT_MODEL, aboutSeen: false });
    expect(toCoachState('junk')).toEqual(toCoachState(undefined));
  });
  it('keeps a valid saved state and drops what it does not know', () => {
    expect(toCoachState({ apiKey: ' sk-ant-1 ', model: 'claude-haiku-5-5', aboutSeen: true })).toEqual({
      apiKey: 'sk-ant-1',
      model: 'claude-haiku-5-5',
      aboutSeen: true,
    });
    expect(toCoachState({ apiKey: '  ', model: 'gpt', aboutSeen: 'yes' })).toEqual(toCoachState(null));
  });
});

describe('the coach store', () => {
  it('saves, replaces and removes the key, and keeps the model and About flag through a removal', () => {
    saveKey(' sk-ant-one ');
    expect(getApiKey()).toBe('sk-ant-one');
    setModel('claude-sonnet-5-5');
    markAboutSeen();
    saveKey('sk-ant-two');
    expect(getApiKey()).toBe('sk-ant-two');
    removeKey();
    expect(getApiKey()).toBeNull();
    expect(useCoachStore.getState()).toMatchObject({ model: 'claude-sonnet-5-5', aboutSeen: true });
  });

  it('persists the key, model and About flag on the device, but not where to return to', () => {
    saveKey('sk-ant-one');
    setReturnTo('#/today');
    const saved = JSON.parse(localStorage.getItem(COACH_KEY)!) as { state: Record<string, unknown> };
    expect(saved.state).toEqual({ apiKey: 'sk-ant-one', model: DEFAULT_MODEL, aboutSeen: false });
  });

  it('remembers where to return to and whether the chat reopens there, until it is cleared', () => {
    setReturnTo('#/today', { reopenChat: true });
    expect(useCoachStore.getState()).toMatchObject({ returnTo: '#/today', reopenChat: true });
    setReturnTo(null);
    expect(useCoachStore.getState()).toMatchObject({ returnTo: null, reopenChat: false });
  });

  it('reads the key back after a reload', async () => {
    localStorage.setItem(COACH_KEY, JSON.stringify({ state: { apiKey: 'sk-ant-kept', model: 'bad' }, version: 1 }));
    await useCoachStore.persist.rehydrate();
    expect(getApiKey()).toBe('sk-ant-kept');
    expect(useCoachStore.getState().model).toBe(DEFAULT_MODEL);
  });
});

describe('keyEnding', () => {
  it('is the last four characters, or nothing', () => {
    expect(keyEnding('sk-ant-api03-abcdx7Qa')).toBe('x7Qa');
    expect(keyEnding(null)).toBe('');
  });
});
