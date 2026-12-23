import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { OPEN_COACH_EVENT } from '../../shared/coach';
import { stubNoAnimation } from '../../ui/noAnimation';
import { TrainProvider } from './TrainContext';
import { TrainMenu } from './TrainMenu';
import type { TrainScreenState } from './useTrainScreenState';

// Only what the menu reads.
const state = { swap: { started: false }, openSession: vi.fn(), openPlan: vi.fn() } as unknown as TrainScreenState;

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
});
