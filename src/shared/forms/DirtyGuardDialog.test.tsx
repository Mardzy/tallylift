import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stubNoAnimation } from '../../ui/noAnimation';
import { layers, layersAre } from '../../ui/useBackToClose/layers';
import { DirtyGuardDialog } from './DirtyGuardDialog';
import { formStrings } from './strings';

beforeAll(stubNoAnimation);
afterEach(async () => {
  cleanup();
  await layersAre(0);
});

const show = (prompting: boolean, mirrored = false) => {
  const guard = { prompting, stay: vi.fn(), leave: vi.fn(), navigate: vi.fn(), release: vi.fn() };
  render(
    <FluentProvider theme={webLightTheme}>
      <DirtyGuardDialog guard={guard} mirrored={mirrored} />
    </FluentProvider>,
  );
  return guard;
};

describe('DirtyGuardDialog', () => {
  it('shows nothing until the person is asked', () => {
    show(false);
    expect(screen.queryByText(formStrings.discardTitle)).toBeNull();
  });

  it('keeps editing or discards', () => {
    const guard = show(true);
    fireEvent.click(screen.getByRole('button', { name: formStrings.keepEditing }));
    expect(guard.stay).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: formStrings.discard }));
    expect(guard.leave).toHaveBeenCalled();
  });

  it('keeps editing on Escape', () => {
    const guard = show(true);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(guard.stay).toHaveBeenCalled();
    expect(guard.leave).not.toHaveBeenCalled();
  });

  it('does not start on the discard button', () => {
    show(true);
    expect(document.activeElement).not.toBe(screen.getByRole('button', { name: formStrings.discard }));
  });

  it('works the same when mirrored for left-handed use (ActionRow owns the layout)', () => {
    const guard = show(true, true);
    fireEvent.click(screen.getByRole('button', { name: formStrings.discard }));
    expect(guard.leave).toHaveBeenCalled();
  });

  it('keeps editing on the system Back', async () => {
    const guard = show(true);
    expect(layers()).toBe(1);
    await act(async () => {
      history.back();
    });
    await waitFor(() => expect(guard.stay).toHaveBeenCalledOnce());
    expect(guard.leave).not.toHaveBeenCalled();
    await layersAre(0);
  });

  it('gives focus back to the control that was focused when the dialog opened, on Keep editing and on Escape', async () => {
    const opener = document.createElement('a');
    opener.href = '#/x';
    document.body.append(opener);
    const guard = { prompting: false, stay: vi.fn(), leave: vi.fn(), navigate: vi.fn(), release: vi.fn() };
    const tree = (prompting: boolean) => (
      <FluentProvider theme={webLightTheme}>
        <DirtyGuardDialog guard={{ ...guard, prompting }} />
      </FluentProvider>
    );
    const view = render(tree(false));
    for (const close of [
      () => fireEvent.click(screen.getByRole('button', { name: formStrings.keepEditing })),
      () => fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' }),
    ]) {
      opener.focus();
      view.rerender(tree(true));
      close();
      view.rerender(tree(false));
      await waitFor(() => expect(document.activeElement).toBe(opener));
      (document.activeElement as HTMLElement).blur();
    }
    opener.remove();
  });
});
