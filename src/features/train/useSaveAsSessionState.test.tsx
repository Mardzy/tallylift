import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { Controller } from 'react-hook-form';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../exercises.json';
import { parseProgram, setRotation, setSession } from '../../../lib/program';
import { createFsStore, type WritableStore } from '../../../lib/store/fs-store';
import { memoryFs } from '../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../lib/types';
import { TextField } from '../../shared/forms';
import { sampleFiles } from '../../data/sample';
import { showToast } from '../../toast';
import { useSaveAsSessionState } from './useSaveAsSessionState';
import { useSplitInfoState } from './useSplitInfoState';
import { queryWrapper } from '../../../test/query-wrapper';

vi.mock('../../toast', () => ({ showToast: vi.fn() }));

let store: WritableStore;
beforeEach(() => {
  cleanup();
  store = createFsStore(memoryFs({ ...sampleFiles }), exercises as ExerciseNames);
  vi.mocked(showToast).mockClear();
});

const onClose = vi.fn();
const onDone = vi.fn();

function Form({ sessionName }: { sessionName: string }) {
  const info = useSplitInfoState(store);
  const form = useSaveAsSessionState({ store, info, date: '2026-12-11', sessionName, onClose, onDone });
  return (
    <FluentProvider theme={webLightTheme}>
      <TextField control={form.control} name="name" label="Name" />
      <Controller
        control={form.control}
        name="where"
        render={({ field }) => (
          <input
            type="checkbox"
            aria-label="In rotation"
            checked={field.value === 'rotation'}
            onChange={e => field.onChange(e.target.checked ? 'rotation' : 'spare')}
          />
        )}
      />
      <button onClick={form.save}>Save</button>
    </FluentProvider>
  );
}
const open = async (name: string) => {
  onClose.mockClear();
  onDone.mockClear();
  render(<Form sessionName={name} />, { wrapper: queryWrapper() });
  await waitFor(() => expect(screen.getByLabelText('Name')).toBeTruthy());
  await new Promise(r => setTimeout(r, 20));
};
const save = () => fireEvent.click(screen.getByText('Save'));
const alerts = () => screen.queryAllByRole('alert').map(a => a.textContent);

describe('useSaveAsSessionState', () => {
  it('refuses a name already in the split, under the name box, and focuses it', async () => {
    await open('Pull A');
    save();
    await waitFor(() => expect(alerts()).toEqual(['A session with this name already exists']));
    expect(document.activeElement).toBe(screen.getByLabelText('Name'));
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each([
    ['', 'Name is required'],
    ['x'.repeat(51), 'Name is too long (50 characters at most)'],
    ['a|b', "Name can't contain | or #"],
    ['a#b', "Name can't contain | or #"],
  ])('refuses %j', async (value, message) => {
    await open('Arms');
    fireEvent.change(screen.getByLabelText('Name'), { target: { value } });
    save();
    await waitFor(() => expect(alerts()).toEqual([message]));
    expect(onDone).not.toHaveBeenCalled();
  });

  it('keeps the name box a plain text box', async () => {
    await open('Arms');
    expect(screen.getByLabelText('Name').getAttribute('type')).toBe('text');
  });

  it('saves a spare session outside the rotation, as the program file it always wrote', async () => {
    const before = (await store.readProgramMd('sam'))!;
    await open('  Arms ');
    save();
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
    const after = (await store.readProgramMd('sam'))!;
    const plan = (await store.readLogs('sam'))['2026-12-11']?.plan ?? [];
    expect(after).toBe(
      setSession(before, null, {
        name: 'Arms',
        description: '',
        extra: '',
        sections: [{ name: '', slots: slotsOf(plan) }],
      }),
    );
    expect(parseProgram(after).rotation).not.toContain('Arms');
    expect(showToast).toHaveBeenCalledWith('Saved Arms as a spare session');
  });

  it('adds it to the end of the rotation when asked', async () => {
    const before = (await store.readProgramMd('sam'))!;
    await open('Arms');
    fireEvent.click(screen.getByLabelText('In rotation'));
    save();
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    const after = (await store.readProgramMd('sam'))!;
    const plan = (await store.readLogs('sam'))['2026-12-11']?.plan ?? [];
    const withSession = setSession(before, null, {
      name: 'Arms',
      description: '',
      extra: '',
      sections: [{ name: '', slots: slotsOf(plan) }],
    });
    expect(after).toBe(setRotation(withSession, [...parseProgram(before).rotation, 'Arms']));
    expect(showToast).toHaveBeenCalledWith('Saved Arms in the rotation');
  });
});

const slotsOf = (plan: { exercise: string; sets: { reps: string }[] }[]) =>
  plan.map(p => ({
    exercise: p.exercise,
    sets: `${p.sets.length} x ${p.sets[0]?.reps.replace(/\+$/, '') ?? '8'}`,
    rpe: '',
    notes: '',
  }));
