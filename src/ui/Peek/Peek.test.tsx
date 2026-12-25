import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stubNoAnimation } from '../noAnimation';
import { layersAre } from '../useBackToClose/layers';
import { Peek } from './Peek';

beforeAll(stubNoAnimation);
afterEach(async () => {
  cleanup();
  await layersAre(0);
});

function peek() {
  const onOpenChange = vi.fn();
  render(
    <FluentProvider theme={webLightTheme}>
      <Peek open onOpenChange={onOpenChange} title="Cable Curl" closeLabel="Close">
        <p>Body text</p>
      </Peek>
    </FluentProvider>,
  );
  return onOpenChange;
}

const touch = (x: number, y: number) => ({
  touches: [{ clientX: x, clientY: y }],
  changedTouches: [{ clientX: x, clientY: y }],
});
const swipe = (from: [number, number], to: [number, number]) => {
  const surface = screen.getByRole('dialog', { name: 'Cable Curl' });
  fireEvent.touchStart(surface, touch(...from));
  fireEvent.touchEnd(surface, touch(...to));
};

describe('Peek', () => {
  it('shows its title and content as a dialog', () => {
    peek();
    expect(screen.getByRole('dialog', { name: 'Cable Curl' })).toBeTruthy();
    expect(screen.getByText('Body text')).toBeTruthy();
  });

  it('closes with the X', () => {
    const onOpenChange = peek();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('closes with a swipe down and a swipe left, not a short or sideways-down drag', () => {
    const onOpenChange = peek();
    swipe([100, 100], [105, 140]);
    swipe([100, 100], [200, 190]);
    expect(onOpenChange).not.toHaveBeenCalled();
    swipe([100, 100], [105, 220]);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    swipe([200, 100], [60, 110]);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it('closes with the system Back', async () => {
    const onOpenChange = peek();
    await layersAre(1);
    history.back();
    await vi.waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });
});
