import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { queryWrapper } from '../../../test/query-wrapper';
import { sampleFiles } from '../../data/sample';
import { showToast } from '../../toast';
import { stubNoAnimation } from '../../ui/noAnimation';
import { PlanSessionSheet } from './PlanSessionSheet';
import { TrainProvider } from './TrainContext';
import { useSplitInfoState } from './useSplitInfoState';
import type { TrainScreenState } from './useTrainScreenState';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));
stubNoAnimation();

let store: WritableStore;
const closeSheet = vi.fn();
const reset = vi.fn();
beforeEach(() => {
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
  closeSheet.mockClear();
  reset.mockClear();
  vi.mocked(showToast).mockClear();
});
afterEach(cleanup);

function Sheet({ shown = true }: { shown?: boolean }) {
  const split = useSplitInfoState(store);
  const value = {
    sheet: shown ? 'plan' : null,
    store,
    split,
    units: 'metric',
    closeSheet,
    onSheetChange: closeSheet,
    reset,
    mirrored: false,
  } as unknown as TrainScreenState;
  return (
    <FluentProvider theme={webLightTheme}>
      <TrainProvider value={value}>
        <PlanSessionSheet />
      </TrainProvider>
    </FluentProvider>
  );
}
const open = async () => {
  render(<Sheet />, { wrapper: queryWrapper() });
  await screen.findByRole('dialog', { name: 'Plan a session' });
  await screen.findAllByRole('radio');
};
const tomorrow = () => new Date(Date.now() + 86_400_000 * 2).toISOString().slice(0, 10);
const day = (iso: string) => store.readLogs('sam').then(logs => logs[iso]);

describe('PlanSessionSheet', () => {
  it('lists the split sessions and plans the chosen one on the picked day', async () => {
    await open();
    const date = tomorrow();
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: date } });
    fireEvent.click(screen.getAllByRole('radio')[1]!);
    fireEvent.click(screen.getByRole('button', { name: 'Plan it' }));
    await waitFor(() => expect(reset).toHaveBeenCalled());
    expect(closeSheet).toHaveBeenCalled();
    const planned = await day(date);
    expect(planned?.status).toBe('planned');
    expect(planned?.plan.length).toBeGreaterThan(0);
    expect(showToast).toHaveBeenCalledOnce();
  });

  it('opens empty again after Cancel: the old day and error are gone', async () => {
    const { rerender } = render(<Sheet />, { wrapper: queryWrapper() });
    await screen.findAllByRole('radio');
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '2020-01-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Plan it' }));
    await screen.findByText('Pick today or a later day');
    rerender(<Sheet shown={false} />);
    rerender(<Sheet />);
    await screen.findAllByRole('radio');
    expect((screen.getByLabelText('Day') as HTMLInputElement).value).toBe('');
    expect(screen.queryByText('Pick today or a later day')).toBeNull();
  });

  it('asks for a day first and writes nothing', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Plan it' }));
    expect(await screen.findByText('Pick a day')).toBeTruthy();
    expect(reset).not.toHaveBeenCalled();
  });

  it('refuses a day that already has a file, and keeps the sheet open', async () => {
    await open();
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '2026-12-11' } });
    fireEvent.click(screen.getByRole('button', { name: 'Plan it' }));
    expect(await screen.findByText(/Pick today or a later day|already has a workout/)).toBeTruthy();
    expect(closeSheet).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
  });
});
