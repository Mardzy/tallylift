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
    expect(items).toEqual(["Dec. 25 '26 · Push A", "Dec. 30 '26 · Pull A"]);
  });

  it('shows just the day when a plan has no session name', () => {
    show('upcoming', [{ date: '2026-12-25', session: '' }]);
    expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual(["Dec. 25 '26"]);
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
