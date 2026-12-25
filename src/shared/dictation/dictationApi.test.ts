import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dictationPluginPresent } from './dictationApi';
import { pluginDictationApi } from './useDictationState';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('@tauri-apps/api/core', () => ({
  invoke,
  Channel: class {
    onmessage: ((m: unknown) => void) | undefined;
  },
}));

beforeEach(() => invoke.mockReset());

describe('dictationPluginPresent', () => {
  it('is true only in the Tauri shell on Android', () => {
    const android = 'Mozilla/5.0 (Linux; Android 14)';
    expect(dictationPluginPresent({ __TAURI_INTERNALS__: {} }, android)).toBe(true);
    expect(dictationPluginPresent({}, android)).toBe(false);
    expect(dictationPluginPresent({ __TAURI_INTERNALS__: {} }, 'Mozilla/5.0 (Macintosh)')).toBe(false);
  });
});

describe('pluginDictationApi', () => {
  it('is not available outside the Android app, and does not ask the plugin', async () => {
    expect(await pluginDictationApi.available()).toBe(false);
    expect(invoke).not.toHaveBeenCalled();
  });

  it('start passes a channel, forwards partial text and resolves with the phrase', async () => {
    invoke.mockImplementationOnce(async (...all: unknown[]) => {
      const args = all[1] as { onPartial: { onmessage: (m: unknown) => void } };
      args.onPartial.onmessage({ text: '80 for' });
      return { text: '80 for 8' };
    });
    const heard: string[] = [];
    expect(await pluginDictationApi.start(text => heard.push(text))).toBe('80 for 8');
    expect(heard).toEqual(['80 for']);
    expect(invoke).toHaveBeenCalledOnce();
    expect(invoke.mock.calls[0]?.[0]).toBe('plugin:speech|start_dictation');
  });

  it('stop and cancel call their commands', async () => {
    invoke.mockResolvedValue(undefined);
    await pluginDictationApi.stop();
    await pluginDictationApi.cancel();
    expect(invoke.mock.calls.map(call => call[0])).toEqual([
      'plugin:speech|stop_dictation',
      'plugin:speech|cancel_dictation',
    ]);
  });
});
