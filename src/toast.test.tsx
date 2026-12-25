// showToast() through the app's real Fluent Toaster, at the top of the screen.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppToaster } from './app/AppToaster';
import { dismissToast, showToast } from './toast';

// Fluent animates a toast with the Web Animations API. happy-dom rejects an animation that is cancelled while it plays
// (a browser doesn't), so the tests give elements an animation that has already finished.
const finishedAnimation = () => ({
  playState: 'finished',
  playbackRate: 1,
  finished: Promise.resolve(),
  set onfinish(done: (() => void) | null) {
    setTimeout(() => done?.(), 0);
  },
  set oncancel(_cancelled: (() => void) | null) {
    /* the toast never cancels */
  },
  cancel: () => undefined,
  finish: () => undefined,
  pause: () => undefined,
  play: () => undefined,
  reverse: () => undefined,
  persist: () => undefined,
});
beforeEach(() => {
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, writable: true, value: finishedAnimation });
});

afterEach(() => {
  act(() => dismissToast());
  cleanup();
});

describe('showToast', () => {
  it('shows text in a status named Notification', async () => {
    render(<AppToaster />);
    act(() => showToast('Saved set 1'));
    const toast = await screen.findByRole('status', { name: 'Notification' });
    expect(toast.textContent).toContain('Saved set 1');
  });

  it('shows toasts at the top of the screen', async () => {
    render(<AppToaster />);
    act(() => showToast('Saved'));
    await screen.findByRole('status', { name: 'Notification' });
    expect(document.querySelector('[data-toaster-position="top"]')).not.toBeNull();
    expect(document.querySelector('[data-toaster-position="bottom-end"]')).toBeNull();
  });

  it('shows an action that closes the toast and then runs', async () => {
    render(<AppToaster />);
    const run = vi.fn();
    act(() => showToast('Deleted set 1', { label: 'Undo', run }));
    const toast = await screen.findByRole('status', { name: 'Notification' });
    fireEvent.click(toast.querySelector('button')!);
    expect(run).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('status', { name: 'Notification' })).toBeNull());
  });

  it('closes the toast on Tab from the action, without running it, so keyboard focus is not trapped', async () => {
    render(<AppToaster />);
    const run = vi.fn();
    act(() => showToast('Saved set 1', { label: 'Undo', run }));
    const toast = await screen.findByRole('status', { name: 'Notification' });
    const undo = toast.querySelector('button')!;
    fireEvent.keyDown(undo, { key: 'Tab', shiftKey: true });
    expect(screen.queryByRole('status', { name: 'Notification' })).not.toBeNull();
    fireEvent.keyDown(undo, { key: 'Tab' });
    expect(run).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('status', { name: 'Notification' })).toBeNull());
  });

  it('shows no button when there is no action', async () => {
    render(<AppToaster />);
    act(() => showToast('Saved'));
    const toast = await screen.findByRole('status', { name: 'Notification' });
    expect(toast.querySelector('button')).toBeNull();
  });

  it('replaces the toast showing with the next one', async () => {
    render(<AppToaster />);
    act(() => showToast('First'));
    await screen.findByText('First');
    act(() => showToast('Second'));
    await screen.findByText('Second');
    await waitFor(() => expect(screen.queryByText('First')).toBeNull());
  });

  it('can be dismissed', async () => {
    render(<AppToaster />);
    act(() => showToast('Saved'));
    await screen.findByRole('status', { name: 'Notification' });
    act(() => dismissToast());
    await waitFor(() => expect(screen.queryByRole('status', { name: 'Notification' })).toBeNull());
  });

  it('does nothing, and does not throw, before the Toaster is mounted', () => {
    expect(() => showToast('Too early')).not.toThrow();
    expect(() => dismissToast()).not.toThrow();
  });
});
