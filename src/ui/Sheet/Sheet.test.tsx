import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Button } from '../Button';
import { stubMatchMedia } from '../ListDetail/stubMatchMedia';
import { stubNoAnimation } from '../noAnimation';
import { layersAre } from '../useBackToClose/layers';
import { Sheet } from './Sheet';

beforeAll(stubNoAnimation);

afterEach(async () => {
  cleanup();
  vi.unstubAllGlobals();
  await layersAre(0);
});

const sheet = (width: number, open = true) => {
  stubMatchMedia(width);
  const onOpenChange = vi.fn();
  render(
    <FluentProvider theme={webLightTheme}>
      <Sheet
        open={open}
        onOpenChange={onOpenChange}
        title="Pick a day"
        actions={{ primary: <Button appearance="primary">Done</Button>, secondary: <Button>Cancel</Button> }}
      >
        <p>Body text</p>
      </Sheet>
    </FluentProvider>,
  );
  return onOpenChange;
};

describe('Sheet', () => {
  it('is a dialog from 600 px, with its content and buttons', () => {
    sheet(820);
    expect(screen.getByRole('dialog', { name: 'Pick a day' })).toBeTruthy();
    expect(screen.getByText('Body text')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy();
  });

  it('is a bottom drawer under 600 px, with the same content and buttons', () => {
    sheet(360);
    const drawer = screen.getByRole('dialog', { name: 'Pick a day' });
    expect(drawer.className).toContain('fui-OverlayDrawer');
    expect(screen.getByText('Body text')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  });

  it('moves focus into the bottom drawer and keeps it exposed to assistive technology (#218)', async () => {
    sheet(360);
    const drawer = screen.getByRole('dialog', { name: 'Pick a day' });
    await waitFor(() => expect(document.activeElement).toBe(drawer));
    expect(drawer.getAttribute('aria-hidden')).toBeNull();
  });

  it('gives focus back to what had it when the sheet closes', async () => {
    stubMatchMedia(360);
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();
    const view = (open: boolean) => (
      <FluentProvider theme={webLightTheme}>
        <Sheet open={open} onOpenChange={vi.fn()} title="Pick a day" actions={{ primary: <Button>Done</Button> }}>
          <p>Body text</p>
        </Sheet>
      </FluentProvider>
    );
    const { rerender } = render(view(true));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('dialog')));
    rerender(view(false));
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    trigger.remove();
  });

  it('shows nothing when closed', () => {
    sheet(360, false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('reports a close from Escape', () => {
    const onOpenChange = sheet(820);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('keeps the children mounted when resized across 600 px', () => {
    const matchMedia = stubMatchMedia(360);
    render(
      <FluentProvider theme={webLightTheme}>
        <Sheet open onOpenChange={vi.fn()} title="Pick a day" actions={{ primary: <Button>Done</Button> }}>
          <input aria-label="Note" />
        </Sheet>
      </FluentProvider>,
    );
    const input = screen.getByLabelText('Note');
    fireEvent.change(input, { target: { value: 'typed' } });
    act(() => matchMedia.setWidth(820));
    expect(screen.getByRole('dialog').className).not.toContain('fui-OverlayDrawer');
    expect(screen.getByLabelText('Note')).toBe(input);
    expect((input as HTMLInputElement).value).toBe('typed');
  });

  it('closes on the system Back instead of leaving the page', async () => {
    const onOpenChange = sheet(390);
    await act(async () => {
      history.back();
    });
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });
});
