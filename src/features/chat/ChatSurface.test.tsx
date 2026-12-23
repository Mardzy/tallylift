import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { setSettings } from '../../shared/settings';
import { stubMatchMedia } from '../../ui/ListDetail/stubMatchMedia';
import { stubNoAnimation } from '../../ui/noAnimation';
import { layers, layersAre } from '../../ui/useBackToClose/layers';
import { ChatSurface } from './ChatSurface';
import { chatStore } from './useChatStore';

beforeAll(stubNoAnimation);

beforeEach(() => setSettings({ leftHanded: false, theme: 'light' }));

afterEach(async () => {
  cleanup();
  chatStore.setState({ isOpen: false, opener: null });
  vi.unstubAllGlobals();
  await layersAre(0);
});

const open = (width: number, props: Parameters<typeof ChatSurface>[0] = {}) => {
  const media = stubMatchMedia(width);
  render(<ChatSurface {...props} />);
  act(() => chatStore.getState().open());
  return media;
};

const dialog = () => document.querySelector<HTMLElement>('[data-surface]')!;

describe('ChatSurface', () => {
  it('shows nothing while closed', () => {
    stubMatchMedia(360);
    render(<ChatSurface />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each([
    [599, 'sheet'],
    [600, 'panel'],
    [1439, 'panel'],
    [1440, 'inline'],
  ])('at %i px it is a %s', (width, surface) => {
    open(width);
    expect(dialog().dataset.surface).toBe(surface);
  });

  it('is a bottom sheet under 600 px and a side panel from 600 px', () => {
    const media = open(599);
    expect(dialog().dataset.surface).toBe('sheet');
    act(() => media.setWidth(600));
    expect(dialog().dataset.surface).toBe('panel');
  });

  it('is a non-modal overlay from 600 px, so the screen behind still works', () => {
    open(820);
    expect(screen.getByRole('dialog').getAttribute('aria-modal')).not.toBe('true');
  });

  it('is modal on a phone', () => {
    open(360);
    expect(screen.getByRole('dialog', { name: 'AI coach' }).getAttribute('aria-modal')).toBe('true');
  });

  it('is an inline drawer from 1440 px', () => {
    const media = open(1439);
    expect(dialog().className).toContain('fui-OverlayDrawer');
    act(() => media.setWidth(1440));
    expect(dialog().className).toContain('fui-InlineDrawer');
  });

  it('opens on the left in left-handed mode', () => {
    setSettings({ leftHanded: true });
    open(820);
    expect(dialog().dataset.side).toBe('start');
    expect(dialog().className).toContain('fui-OverlayDrawer');
  });

  it('closes from Close and returns focus to the opener', async () => {
    vi.useFakeTimers();
    stubMatchMedia(360);
    render(
      <>
        <button>Opener</button>
        <ChatSurface />
      </>,
    );
    const opener = screen.getByRole('button', { name: 'Opener' });
    opener.focus();
    act(() => chatStore.getState().open());
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await act(async () => void vi.runAllTimers());
    vi.useRealTimers();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(chatStore.getState().isOpen).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it('closes on Escape', () => {
    open(820);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(chatStore.getState().isOpen).toBe(false);
  });

  it('shows New conversation only when told there are messages, and calls back', () => {
    open(820, { hasMessages: false });
    expect(screen.queryByRole('button', { name: 'New conversation' })).toBeNull();
    cleanup();
    chatStore.setState({ isOpen: false });
    const onNewConversation = vi.fn();
    open(820, { hasMessages: true, onNewConversation });
    fireEvent.click(screen.getByRole('button', { name: 'New conversation' }));
    expect(onNewConversation).toHaveBeenCalledOnce();
  });

  it('keeps its children mounted when resized across 1440 px', () => {
    const media = open(820, { children: <input aria-label="Note" /> });
    const input = screen.getByLabelText('Note');
    act(() => media.setWidth(1440));
    expect(screen.getByLabelText('Note')).toBe(input);
  });

  it('has icon buttons of at least 48 px, named for what they do', () => {
    open(820, { hasMessages: true });
    expect(screen.getByRole('heading', { name: 'AI coach' })).toBeTruthy();
    for (const name of ['New conversation', 'Close']) {
      const style = getComputedStyle(screen.getByRole('button', { name }));
      expect(parseInt(style.minHeight, 10), name).toBeGreaterThanOrEqual(48);
      expect(parseInt(style.minWidth, 10), name).toBeGreaterThanOrEqual(48);
    }
  });

  it('keeps its children mounted across Close, so the conversation survives', () => {
    open(820, { children: <input aria-label="Note" /> });
    const input = screen.getByLabelText('Note') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'typed' } });
    act(() => chatStore.getState().close());
    expect(chatStore.getState().isOpen).toBe(false);
    act(() => chatStore.getState().open());
    expect(screen.getByLabelText('Note')).toBe(input);
    expect(input.value).toBe('typed');
  });

  it('closes on the system Back on a phone and as a side panel, and leaves no layer behind', async () => {
    for (const width of [360, 820]) {
      open(width);
      expect(layers()).toBe(1);
      await act(async () => {
        history.back();
      });
      await waitFor(() => expect(chatStore.getState().isOpen).toBe(false));
      await layersAre(0);
      cleanup();
    }
  });

  it('beside the content (1440 px) Back is left to the page', () => {
    open(1440);
    expect(layers()).toBe(0);
  });
});
