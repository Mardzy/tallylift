import { act, cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useRestoreFocus } from './useRestoreFocus';

afterEach(cleanup);

function Probe({ open }: { open: boolean }) {
  useRestoreFocus(open);
  return null;
}

const setup = () => {
  const button = document.createElement('button');
  document.body.append(button);
  button.focus();
  const view = render(<Probe open={false} />);
  return { button, view };
};

describe('useRestoreFocus', () => {
  it('gives focus back to the element that opened it when it closes and focus is on the body', async () => {
    const { button, view } = setup();
    view.rerender(<Probe open />);
    act(() => button.blur());
    view.rerender(<Probe open={false} />);
    await waitFor(() => expect(document.activeElement).toBe(button));
    button.remove();
  });

  it('leaves focus alone when it already went somewhere', async () => {
    const { button, view } = setup();
    const other = document.createElement('input');
    document.body.append(other);
    view.rerender(<Probe open />);
    other.focus();
    view.rerender(<Probe open={false} />);
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(document.activeElement).toBe(other);
    button.remove();
    other.remove();
  });

  it('does nothing when the opener left the page', async () => {
    const { button, view } = setup();
    view.rerender(<Probe open />);
    button.remove();
    view.rerender(<Probe open={false} />);
    await new Promise(resolve => requestAnimationFrame(resolve));
    expect(document.activeElement).toBe(document.body);
  });
});
