import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../../ui';
import { FloatingButton } from './FloatingButton';
import { chatStore } from './useChatStore';

afterEach(() => {
  cleanup();
  chatStore.setState({ isOpen: false, opener: null });
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const box = (left: number, top: number, right: number, bottom: number) =>
  ({ left, top, right, bottom, width: right - left, height: bottom - top }) as DOMRect;

const wrap = (extra?: React.ReactNode) =>
  render(
    <FluentProvider theme={webLightTheme}>
      {extra}
      <FloatingButton bar mirrored={false} />
    </FluentProvider>,
  );

/** By class, not role: a yielded button is aria-hidden. */
const aiCoach = () => document.querySelector<HTMLButtonElement>('.tl-FloatingButton')!;

describe('FloatingButton', () => {
  it('reads "AI" with a chat icon and is announced as "AI coach"', () => {
    wrap();
    const button = screen.getByRole('button', { name: 'AI coach' });
    expect(button.textContent).toBe('AI');
    expect(button.querySelector('svg')).not.toBeNull();
  });

  it('opens the AI coach, which gives focus back to the button', () => {
    wrap();
    fireEvent.click(aiCoach());
    expect(chatStore.getState().isOpen).toBe(true);
    expect(chatStore.getState().opener).toBe(aiCoach());
  });

  it('yields while the AI coach is open and comes back when it closes', async () => {
    wrap();
    expect(aiCoach().tabIndex).not.toBe(-1);
    act(() => chatStore.getState().open());
    await waitFor(() => expect(aiCoach().tabIndex).toBe(-1));
    act(() => chatStore.getState().close());
    await waitFor(() => expect(aiCoach().tabIndex).not.toBe(-1));
  });

  it('yields while a primary button is under it, and not for another button', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (this.classList.contains('tl-FloatingButton')) return box(280, 600, 344, 648);
      if (this.hasAttribute('data-primary-action')) return box(16, 620, 344, 668);
      return box(0, 0, 0, 0);
    });
    wrap(<Button>Skip</Button>);
    await waitFor(() => expect(aiCoach().tabIndex).not.toBe(-1));
    cleanup();
    wrap(<Button appearance="primary">Log set</Button>);
    await waitFor(() => expect(aiCoach().tabIndex).toBe(-1));
  });

  it('yields while the keyboard is up', async () => {
    const viewport = new EventTarget() as EventTarget & { height: number };
    viewport.height = 740;
    vi.stubGlobal('innerHeight', 740);
    vi.stubGlobal('visualViewport', viewport);
    wrap();
    expect(aiCoach().tabIndex).not.toBe(-1);
    viewport.height = 380;
    act(() => void viewport.dispatchEvent(new Event('resize')));
    await waitFor(() => expect(aiCoach().tabIndex).toBe(-1));
  });
});
