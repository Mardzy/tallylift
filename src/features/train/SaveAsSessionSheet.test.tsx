import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { parseProgram } from '../../../lib/program';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { sampleFiles } from '../../data/sample';
import { showToast } from '../../toast';
import { stubNoAnimation } from '../../ui/noAnimation';
import { SaveAsSessionSheet } from './SaveAsSessionSheet';
import { TrainProvider } from './TrainContext';
import type { TrainScreenState } from './useTrainScreenState';
import { useSplitInfoState } from './useSplitInfoState';
import { queryWrapper } from '../../../test/query-wrapper';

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

function Sheet({ title }: { title: string }) {
  const split = useSplitInfoState(store);
  const value = {
    sheet: 'save',
    store,
    split,
    closeSheet,
    onSheetChange: closeSheet,
    reset,
    mirrored: false,
    train: { date: '2026-12-11', title },
  } as unknown as TrainScreenState;
  return (
    <FluentProvider theme={webLightTheme}>
      <TrainProvider value={value}>
        <SaveAsSessionSheet />
      </TrainProvider>
    </FluentProvider>
  );
}
const open = async (title: string) => {
  render(<Sheet title={title} />, { wrapper: queryWrapper() });
  await screen.findByRole('dialog', { name: 'Save as a session' });
  await new Promise(r => setTimeout(r, 20));
};
const program = async () => parseProgram((await store.readProgramMd('sam'))!);

describe('SaveAsSessionSheet', () => {
  it('starts with today\'s name in a plain text box, and "spare" chosen', async () => {
    await open('Arms');
    const name = screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement;
    expect(name.value).toBe('Arms');
    expect(name.type).toBe('text');
    expect((screen.getByRole('radio', { name: /Spare session/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByRole('radiogroup', { name: 'Where to keep it' })).toBeTruthy();
  });

  it('saves at the end of the rotation when that radio is picked', async () => {
    await open('Arms');
    fireEvent.click(screen.getByRole('radio', { name: 'Add to the end of the rotation' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(reset).toHaveBeenCalled());
    expect(closeSheet).toHaveBeenCalled();
    expect((await program()).rotation.at(-1)).toBe('Arms');
    expect(showToast).toHaveBeenCalledWith('Saved Arms in the rotation');
  });

  it('saves a spare session by default', async () => {
    await open('Arms');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(reset).toHaveBeenCalled());
    const p = await program();
    expect(p.sessions.map(s => s.name)).toContain('Arms');
    expect(p.rotation).not.toContain('Arms');
    expect(showToast).toHaveBeenCalledWith('Saved Arms as a spare session');
  });

  it('shows a bad name under the box, focuses it and writes nothing', async () => {
    await open('Pull A');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findByRole('alert')).textContent).toBe('A session with this name already exists');
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
    expect(reset).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
  });

  it('Cancel closes without writing', async () => {
    const before = await store.readProgramMd('sam');
    await open('Arms');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(closeSheet).toHaveBeenCalled();
    expect(await store.readProgramMd('sam')).toBe(before);
    expect(showToast).not.toHaveBeenCalled();
  });
});
