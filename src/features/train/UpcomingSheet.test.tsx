import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stubNoAnimation } from '../../ui/noAnimation';
import { TrainProvider } from './TrainContext';
import { UpcomingSheet } from './UpcomingSheet';
import type { TrainScreenState } from './useTrainScreenState';

beforeAll(stubNoAnimation);
afterEach(cleanup);

const closeSheet = vi.fn();
const plans = [
  { date: '2026-12-25', session: 'Push A' },
  { date: '2026-12-30', session: 'Pull A' },
];
const show = (sheet: string | null, upcoming: unknown[] = plans) =>
  render(
    <FluentProvider theme={webLightTheme}>
      <TrainProvider
        value={
          {
            sheet,
            closeSheet,
            onSheetChange: closeSheet,
            mirrored: false,
            upcoming,
            store: {},
            split: null,
            units: 'metric',
            reset: vi.fn(),
          } as unknown as TrainScreenState
        }
      >
        <UpcomingSheet />
      </TrainProvider>
    </FluentProvider>,
  );

describe('UpcomingSheet', () => {
  it('lists each planned day with its session, in order', () => {
    show('upcoming');
    const items = screen.getAllByRole('listitem').map(li => li.textContent);
    expect(items).toEqual([
      "Dec. 25 '26 · Push AChange dayChange sessionRemove",
      "Dec. 30 '26 · Pull AChange dayChange sessionRemove",
    ]);
  });

  it('shows just the day when a plan has no session name', () => {
    show('upcoming', [{ date: '2026-12-25', session: '' }]);
    expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual([
      "Dec. 25 '26Change dayChange sessionRemove",
    ]);
  });

  it('opens the new-day form for the plan whose Change day was tapped, and Back returns to the list', () => {
    show('upcoming');
    fireEvent.click(screen.getByRole('button', { name: "Change day of Pull A, Dec. 30 '26" }));
    expect(screen.getByRole('dialog', { name: 'Change day' })).toBeTruthy();
    expect(screen.getByText("Move Pull A from Dec. 30 '26 to another day.")).toBeTruthy();
    expect(screen.getByLabelText('New day')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('dialog', { name: 'Upcoming plans' })).toBeTruthy();
  });

  it('names a plan with no session by its day only', () => {
    show('upcoming', [{ date: '2026-12-25', session: '' }]);
    fireEvent.click(screen.getByRole('button', { name: "Change day, Dec. 25 '26" }));
    expect(screen.getByText("Move the plan from Dec. 25 '26 to another day.")).toBeTruthy();
  });

  it('closes with Close', () => {
    show('upcoming');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(closeSheet).toHaveBeenCalled();
  });

  it('draws nothing while another sheet is open', () => {
    show('plan');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
