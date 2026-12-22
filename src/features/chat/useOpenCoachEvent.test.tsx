import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { requestOpenCoach } from '../../shared/coach';
import { chatStore } from './useChatStore';
import { useOpenCoachEvent } from './useOpenCoachEvent';

afterEach(() => {
  cleanup();
  chatStore.setState({ isOpen: false, opener: null });
});

function Probe() {
  useOpenCoachEvent();
  return null;
}

describe('useOpenCoachEvent', () => {
  it('opens the AI coach and remembers who asked', () => {
    render(<Probe />);
    const button = document.createElement('button');
    requestOpenCoach(button);
    expect(chatStore.getState().isOpen).toBe(true);
    expect(chatStore.getState().opener).toBe(button);
  });
  it('stops listening when unmounted', () => {
    render(<Probe />).unmount();
    requestOpenCoach(null);
    expect(chatStore.getState().isOpen).toBe(false);
  });
});
