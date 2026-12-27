import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_MODEL } from '../../../lib/agent/client';
import { removeKey, saveKey } from './coachKey';
import { getSecretStore } from '../secrets';
import {
  COACH_KEY,
  dismissCoachButton,
  getApiKey,
  keyEnding,
  markAboutSeen,
  setModel,
  setReturnTo,
  toCoachState,
  useCoachButtonVisible,
  useCoachStore,
} from './useCoachStore';

beforeEach(() => {
  localStorage.clear();
  useCoachStore.setState({ ...toCoachState(null), keyStatus: 'ready', returnTo: null });
});

describe('toCoachState', () => {
  it('defaults to no key, the default model and About unread', () => {
    expect(toCoachState(null)).toEqual({
      apiKey: null,
      model: DEFAULT_MODEL,
      aboutSeen: false,
      buttonDismissed: false,
      spend: { months: {}, since: null },
    });
    expect(toCoachState('junk')).toEqual(toCoachState(undefined));
  });
  it('keeps a valid saved state and drops what it does not know', () => {
    expect(toCoachState({ apiKey: ' sk-ant-1 ', model: 'claude-haiku-5-5', aboutSeen: true })).toEqual({
      apiKey: 'sk-ant-1',
      model: 'claude-haiku-5-5',
      aboutSeen: true,
      buttonDismissed: false,
      spend: { months: {}, since: null },
    });
    expect(toCoachState({ apiKey: '  ', model: 'gpt', aboutSeen: 'yes' })).toEqual(toCoachState(null));
  });
});

describe('the coach store', () => {
  it('saves, replaces and removes the key, and keeps the model and About flag through a removal', async () => {
    await saveKey(' sk-ant-one ');
    expect(getApiKey()).toBe('sk-ant-one');
    setModel('claude-sonnet-5-5');
    markAboutSeen();
    await saveKey('sk-ant-two');
    expect(getApiKey()).toBe('sk-ant-two');
    await removeKey();
    expect(getApiKey()).toBeNull();
    expect(useCoachStore.getState()).toMatchObject({ model: 'claude-sonnet-5-5', aboutSeen: true });
  });

  it('persists the model and About flag on the device, but not the key or where to return to', async () => {
    await saveKey('sk-ant-one');
    setReturnTo('#/today');
    const saved = JSON.parse(localStorage.getItem(COACH_KEY)!) as { state: Record<string, unknown> };
    expect(saved.state).toEqual({
      model: DEFAULT_MODEL,
      buttonDismissed: false,
      aboutSeen: false,
      spend: { months: {}, since: null },
    });
    expect(await getSecretStore().get('anthropicKey')).toBe('sk-ant-one');
  });

  it('remembers where to return to and whether the chat reopens there, until it is cleared', () => {
    setReturnTo('#/today', { reopenChat: true });
    expect(useCoachStore.getState()).toMatchObject({ returnTo: '#/today', reopenChat: true });
    setReturnTo(null);
    expect(useCoachStore.getState()).toMatchObject({ returnTo: null, reopenChat: false });
  });
});

describe('keyEnding', () => {
  it('is the last four characters, or nothing', () => {
    expect(keyEnding('sk-ant-api03-abcdx7Qa')).toBe('x7Qa');
    expect(keyEnding(null)).toBe('');
  });
});

describe('the AI coach button', () => {
  afterEach(() => useCoachStore.setState({ apiKey: null, buttonDismissed: false }));

  it('shows with no key until dismissed, and always with a key', () => {
    const { result } = renderHook(() => useCoachButtonVisible());
    expect(result.current).toBe(true);
    act(() => {
      dismissCoachButton();
    });
    expect(result.current).toBe(false);
    act(() => {
      useCoachStore.setState({ apiKey: 'sk-ant-test' });
    });
    expect(result.current).toBe(true);
  });

  it('keeps the dismissal across launches', () => {
    dismissCoachButton();
    expect(localStorage.getItem(COACH_KEY)).toContain('"buttonDismissed":true');
    expect(toCoachState({ buttonDismissed: true }).buttonDismissed).toBe(true);
    expect(toCoachState({}).buttonDismissed).toBe(false);
  });
});
