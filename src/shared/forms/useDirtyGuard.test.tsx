import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { stubNoAnimation } from '../../ui/noAnimation';
import { layers } from '../../ui/useBackToClose/layers';
import { DirtyGuardDialog } from './DirtyGuardDialog';
import { trackHistory } from './historyGuard';
import { formStrings } from './strings';
import { useDirtyGuard } from './useDirtyGuard';

const settle = () => new Promise(done => setTimeout(done, 80));

/**
 * Follow a link: a new history entry with no state (jsdom sends the event itself). jsdom keeps the old entry's state on
 * `location.hash = ...`, which no browser does, so the new entry is made by hand. Real clicks run in e2e/dirty-guard.spec.ts.
 */
async function go(hash: string) {
  await act(async () => {
    history.pushState(null, '', hash);
    await settle();
  });
}

async function back() {
  await act(async () => {
    history.back();
    await settle();
  });
}

beforeAll(stubNoAnimation);
beforeEach(async () => {
  trackHistory(); // the app does this at start, so every entry it visits is numbered
  await go('#/today');
  await go('#/profile/edit');
});
afterEach(cleanup);

describe('useDirtyGuard', () => {
  it('lets an unchanged form leave silently', async () => {
    const { result } = renderHook(() => useDirtyGuard(false));
    await go('#/history');
    expect(location.hash).toBe('#/history');
    expect(result.current.prompting).toBe(false);
  });

  it('undoes a link away from a changed form and asks', async () => {
    const { result } = renderHook(() => ({ guard: useDirtyGuard(true) }));
    await go('#/history');
    expect(location.hash).toBe('#/profile/edit');
    expect(result.current.guard.prompting).toBe(true);
  });

  it('undoes Back and asks', async () => {
    const { result } = renderHook(() => ({ guard: useDirtyGuard(true) }));
    await back();
    expect(location.hash).toBe('#/profile/edit');
    expect(result.current.guard.prompting).toBe(true);
  });

  it('stays when the person keeps editing', async () => {
    const { result } = renderHook(() => useDirtyGuard(true));
    await go('#/history');
    act(() => result.current.stay());
    expect(result.current.prompting).toBe(false);
    expect(location.hash).toBe('#/profile/edit');
  });

  it('goes where the person was headed once they discard', async () => {
    const { result } = renderHook(() => ({ guard: useDirtyGuard(true) }));
    await go('#/history');
    await act(async () => {
      result.current.guard.leave();
      await settle();
    });
    expect(location.hash).toBe('#/history');
    expect(result.current.guard.prompting).toBe(false);
  });

  it('guards the next move too after a discard', async () => {
    const { result } = renderHook(() => useDirtyGuard(true));
    await go('#/history');
    await act(async () => {
      result.current.leave();
      await settle();
    });
    await go('#/today');
    expect(result.current.prompting).toBe(true);
  });

  it('leaves after a save in the same task as the form turning clean', async () => {
    const { result, rerender } = renderHook(({ dirty }) => useDirtyGuard(dirty), { initialProps: { dirty: true } });
    await act(async () => {
      rerender({ dirty: false });
      result.current.navigate('#/profile');
      await settle();
    });
    expect(location.hash).toBe('#/profile');
    expect(result.current.prompting).toBe(false);
  });

  it('leaves after an awaited save', async () => {
    const { result } = renderHook(() => useDirtyGuard(true));
    await act(async () => {
      await settle();
      result.current.navigate('#/profile');
      await settle();
    });
    expect(location.hash).toBe('#/profile');
    expect(result.current.prompting).toBe(false);
  });

  it('forgets a pending question when the form turns clean', async () => {
    const { result, rerender } = renderHook(({ dirty }) => useDirtyGuard(dirty), { initialProps: { dirty: true } });
    await go('#/history');
    expect(result.current.prompting).toBe(true);
    rerender({ dirty: false });
    rerender({ dirty: true });
    expect(result.current.prompting).toBe(false);
  });

  it('stops guarding once the form is no longer changed', async () => {
    const { rerender } = renderHook(({ dirty }) => useDirtyGuard(dirty), { initialProps: { dirty: true } });
    rerender({ dirty: false });
    await go('#/history');
    expect(location.hash).toBe('#/history');
  });

  it('asks the browser before the window closes only while changed', () => {
    const { rerender } = renderHook(({ dirty }) => useDirtyGuard(dirty), { initialProps: { dirty: true } });
    const closing = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(closing()).toBe(true);
    rerender({ dirty: false });
    expect(closing()).toBe(false);
  });
});

describe('useDirtyGuard with its dialog', () => {
  function Form() {
    const guard = useDirtyGuard(true);
    return (
      <FluentProvider theme={webLightTheme}>
        <DirtyGuardDialog guard={guard} />
      </FluentProvider>
    );
  }
  const asked = () => screen.queryByText(formStrings.discardTitle);
  const discard = async () => {
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: formStrings.discard }));
      await settle();
    });
  };

  it('closes on a second Back and stays on the form, then asks again', async () => {
    render(<Form />);
    await back();
    expect(asked()).not.toBeNull();
    expect(layers()).toBe(1);
    await back();
    expect(asked()).toBeNull();
    expect(location.hash).toBe('#/profile/edit');
    expect(layers()).toBe(0);
    await back();
    expect(asked()).not.toBeNull();
  });

  it('goes back on discard, past the layer of the dialog', async () => {
    render(<Form />);
    await back();
    await discard();
    expect(location.hash).toBe('#/today');
  });

  it('follows a link on discard', async () => {
    render(<Form />);
    await go('#/history');
    await discard();
    expect(location.hash).toBe('#/history');
  });

  it('goes forward on discard, though the layer cut off the entry ahead', async () => {
    await go('#/results');
    await back();
    render(<Form />);
    await act(async () => {
      history.forward();
      await settle();
    });
    await discard();
    expect(location.hash).toBe('#/results');
  });
});
