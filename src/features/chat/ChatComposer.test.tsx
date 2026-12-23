import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChatClient } from '../../../lib/agent/client';
import { fakeClient, say } from '../../../lib/agent/fake-client';
import { createToolRegistry } from '../../../lib/agent/tools/registry';
import { createAgentWrites } from '../../../lib/agent/tools/write';
import { createCommandRunner } from '../../../lib/commands';
import { memoryFs } from '../../../lib/store/memory-fs';
import { toCoachState, useCoachStore } from '../../shared/coach';
import { setSettings } from '../../shared/settings';
import { ChatComposer } from './ChatComposer';
import { ChatProvider } from './ChatContext';

const fs = memoryFs({});
const runner = createCommandRunner(fs, {});
const env = {
  writes: createAgentWrites(runner, fs),
  store: runner.store,
  context: () => ({ athlete: 'sam', units: 'metric' as const, today: '2026-12-12' }),
};

beforeEach(() => {
  setSettings({ leftHanded: false, theme: 'light' });
  useCoachStore.setState({ ...toCoachState(null), keyStatus: 'ready', returnTo: null });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** A client that streams a word, then waits until the turn is aborted. */
const hanging: ChatClient = {
  send: (_request, onText, signal) =>
    new Promise((_resolve, reject) => {
      onText('Working');
      signal?.addEventListener('abort', () => reject(new Error('aborted')));
    }),
};

function setup(client: ChatClient) {
  render(
    <FluentProvider theme={webLightTheme}>
      <QueryClientProvider client={new QueryClient()}>
        <ChatProvider env={env} client={client} registry={createToolRegistry([])}>
          <ChatComposer />
        </ChatProvider>
      </QueryClientProvider>
    </FluentProvider>,
  );
  return {
    field: screen.getByRole('textbox', { name: 'Message the AI coach' }) as HTMLTextAreaElement,
    type: (text: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value: text } }),
  };
}

describe('ChatComposer', () => {
  it('shows a disabled plus button that has a name, until it does something', () => {
    setup(fakeClient([]).client);
    expect((screen.getByRole('button', { name: 'Add to message' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('disables Send for an empty or whitespace draft', () => {
    const { type } = setup(fakeClient([]).client);
    const send = screen.getByRole('button', { name: 'Send' });
    expect((send as HTMLButtonElement).disabled).toBe(true);
    type('   \n ');
    expect((send as HTMLButtonElement).disabled).toBe(true);
    type('50 for 10');
    expect((send as HTMLButtonElement).disabled).toBe(false);
  });

  it('sends on Enter, empties the field and keeps focus in it', async () => {
    const fake = fakeClient([say('Done.')]);
    const { field, type } = setup(fake.client);
    type('50 for 10');
    await act(async () => {
      fireEvent.keyDown(field, { key: 'Enter' });
    });
    expect(fake.requests).toHaveLength(1);
    expect(field.value).toBe('');
    expect(document.activeElement).toBe(field);
  });

  it('sends with the Send button', async () => {
    const fake = fakeClient([say('Done.')]);
    const { field, type } = setup(fake.client);
    type('hello');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    });
    expect(fake.requests).toHaveLength(1);
    expect(field.value).toBe('');
    expect(document.activeElement).toBe(field);
  });

  it('adds a line on Shift+Enter and does not send', () => {
    const fake = fakeClient([say('Done.')]);
    const { field, type } = setup(fake.client);
    type('line one');
    const notPrevented = fireEvent.keyDown(field, { key: 'Enter', shiftKey: true });
    expect(notPrevented).toBe(true);
    expect(fake.requests).toHaveLength(0);
  });

  it('does not send on the Enter that confirms an IME composition', () => {
    const fake = fakeClient([say('Done.')]);
    const { field, type } = setup(fake.client);
    type('こんにちは');
    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
    fireEvent.compositionStart(field);
    fireEvent.keyDown(field, { key: 'Enter' });
    fireEvent.compositionEnd(field);
    // Safari sends the Enter after compositionend.
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(fake.requests).toHaveLength(0);
  });

  it('grows with the lines typed, up to five', () => {
    const { field, type } = setup(fakeClient([]).client);
    expect(Number(field.getAttribute('rows'))).toBe(1);
    type('a\nb\nc');
    expect(Number(field.getAttribute('rows'))).toBe(3);
    type('1\n2\n3\n4\n5\n6\n7\n8');
    expect(Number(field.getAttribute('rows'))).toBe(5);
  });

  it('grows for wrapped text, from the measured content height', () => {
    // jsdom has no layout: say each row is 20 px tall and the content is as tall as the wrapped text needs.
    const real = window.getComputedStyle.bind(window);
    const fake: Record<string, string> = { paddingTop: '4px', paddingBottom: '4px', lineHeight: '20px' };
    vi.spyOn(window, 'getComputedStyle').mockImplementation(el => {
      const style = real(el);
      if (!(el instanceof HTMLTextAreaElement)) return style;
      return new Proxy(style, {
        get(target, key) {
          if (typeof key === 'string' && key in fake) return fake[key];
          const value: unknown = Reflect.get(target, key);
          return typeof value === 'function' ? (value as () => unknown).bind(target) : value;
        },
      });
    });
    let height = 28;
    vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockImplementation(() => height);
    const { field, type } = setup(fakeClient([]).client);
    expect(Number(field.getAttribute('rows'))).toBe(1);
    height = 88; // four wrapped lines, no typed newline
    type('a long dictated message with no line break that wraps over four lines');
    expect(Number(field.getAttribute('rows'))).toBe(4);
    height = 308;
    type('a much longer dictated message');
    expect(Number(field.getAttribute('rows'))).toBe(5);
    vi.restoreAllMocks();
  });

  it('puts focus back in the field after Stop', async () => {
    const { field, type } = setup(hanging);
    type('first');
    await act(async () => {
      fireEvent.keyDown(field, { key: 'Enter' });
    });
    const stop = screen.getByRole('button', { name: 'Stop' });
    stop.focus();
    await act(async () => {
      fireEvent.click(stop);
    });
    expect(document.activeElement).toBe(field);
  });

  it('turns Send into Stop while working, keeps the draft editable, and Stop ends the turn', async () => {
    const { field, type } = setup(hanging);
    type('first');
    await act(async () => {
      fireEvent.keyDown(field, { key: 'Enter' });
    });
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    const stop = screen.getByRole('button', { name: 'Stop' }) as HTMLButtonElement;
    expect(stop.disabled).toBe(false);
    type('next thing');
    expect(field.value).toBe('next thing');
    // Enter does not queue a second message behind the running turn.
    await act(async () => {
      fireEvent.keyDown(field, { key: 'Enter' });
    });
    expect(field.value).toBe('next thing');
    await act(async () => {
      fireEvent.click(stop);
    });
    expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();
    expect(field.value).toBe('next thing');
  });

  it('names the model under the field and follows the model setting', () => {
    setup(fakeClient([]).client);
    expect(screen.getByText("Opus 5.5 · dictate with your keyboard's mic")).toBeTruthy();
    act(() => {
      useCoachStore.setState({ model: 'claude-haiku-5-5' });
    });
    expect(screen.getByText("Haiku 5.5 · dictate with your keyboard's mic")).toBeTruthy();
  });
});
