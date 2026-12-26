import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { OPEN_COACH_EVENT, useCoachStore } from '../../shared/coach';
import { stubNoAnimation } from '../../ui/noAnimation';
import { layersAre } from '../../ui/useBackToClose/layers';
import { TrainProvider } from './TrainContext';
import { TrainMenu } from './TrainMenu';
import type { TrainScreenState } from './useTrainScreenState';

// Only what the menu reads.
const state = { swap: { started: false }, openSession: vi.fn() } as unknown as TrainScreenState;

beforeAll(stubNoAnimation);
afterEach(cleanup);

describe('TrainMenu', () => {
  it('has an AI coach row that asks the AI coach to open, naming the menu button as the opener', () => {
    const listener = vi.fn();
    window.addEventListener(OPEN_COACH_EVENT, listener);
    render(
      <FluentProvider theme={webLightTheme}>
        <TrainProvider value={state}>
          <TrainMenu />
        </TrainProvider>
      </FluentProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'More actions' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: 'AI coach' }));
    window.removeEventListener(OPEN_COACH_EVENT, listener);
    expect(listener).toHaveBeenCalledOnce();
    expect((listener.mock.calls[0]![0] as CustomEvent).detail.opener).toBe(trigger);
  });

  it('has no AI coach row once its button is hidden', () => {
    useCoachStore.setState({ apiKey: null, buttonDismissed: true });
    render(
      <FluentProvider theme={webLightTheme}>
        <TrainProvider value={state}>
          <TrainMenu />
        </TrainProvider>
      </FluentProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    expect(screen.queryByRole('menuitem', { name: 'AI coach' })).toBeNull();
    useCoachStore.setState({ buttonDismissed: false });
  });

  it("closes on Android's Back instead of leaving the app", async () => {
    render(
      <FluentProvider theme={webLightTheme}>
        <TrainProvider value={state}>
          <TrainMenu />
        </TrainProvider>
      </FluentProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    await layersAre(1);
    await act(async () => history.back());
    await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'AI coach' })).toBeNull());
    await layersAre(0);
  });

  it('a row that leads to another screen leaves no layer behind, so Back from there is one press', async () => {
    location.hash = '#/today';
    render(
      <FluentProvider theme={webLightTheme}>
        <TrainProvider value={state}>
          <TrainMenu />
        </TrainProvider>
      </FluentProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    await layersAre(1);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Overview' }));
    await waitFor(() => expect(location.hash).toBe('#/today/overview'));
    await layersAre(0);
    await act(async () => history.back());
    await waitFor(() => expect(location.hash).toBe('#/today'));
  });
});
