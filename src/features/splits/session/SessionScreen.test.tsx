import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import exercises from '../../../../exercises.json';
import { parseProgram, setSession } from '../../../../lib/program';
import { createFsStore, type WritableStore } from '../../../../lib/store/fs-store';
import { memoryFs } from '../../../../lib/store/memory-fs';
import type { ExerciseNames } from '../../../../lib/types';
import { setSettings } from '../../../shared/settings';
import { stubNoAnimation } from '../../../ui/noAnimation';
import { splitsFiles, withClient } from '../splitsTestKit';
import { SessionContainer } from './SessionContainer';

vi.mock('../../../toast', () => ({ showToast: vi.fn() }));
beforeAll(stubNoAnimation);

let store: WritableStore;
beforeEach(() => {
  store = createFsStore(memoryFs(splitsFiles()), exercises as ExerciseNames);
  setSettings({ leftHanded: false });
  location.hash = '#/splits/Pull%20A';
});
afterEach(cleanup);

const show = (name = 'Pull A') =>
  render(<SessionContainer store={store} name={name} onChanged={vi.fn()} />, { wrapper: withClient });
const sessions = async () => parseProgram((await store.readProgramMd('paul')) ?? '').sessions.map(s => s.name);

/** Pull A with a second and third exercise, so there is something to move. */
async function withMoreSlots() {
  await store.updateProgram('paul', md => {
    const pull = parseProgram(md).sessions[0]!;
    const more = [
      { exercise: 'Squat', sets: '3 x 5', rpe: '8', notes: 'belt on' },
      { exercise: 'Deadlift', sets: '1 x 5', rpe: '', notes: '' },
    ];
    const first = pull.sections[0]!;
    return setSession(md, 'Pull A', { ...pull, sections: [{ ...first, slots: [...first.slots, ...more] }] });
  });
}
const titles = () => screen.getAllByRole('listitem').map(li => li.textContent ?? '');

describe('SessionScreen', () => {
  it('is titled by the session, with Back to Splits and an Add exercise action', async () => {
    show();
    await screen.findByRole('heading', { level: 1, name: 'Pull A' });
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('#/splits');
    expect(screen.getByRole('link', { name: 'Add exercise' }).getAttribute('href')).toBe(
      '#/splits/Pull%20A/slot/new-0',
    );
  });

  it('lists the exercises with their sets, RPE and notes, and an edit link for each', async () => {
    show();
    const row = (await screen.findByText('Cable Curl')).closest('li')!;
    expect(row.textContent).toContain('2 x 8-10 · RPE 10 · per side');
    expect(within(row).getByRole('link', { name: 'Edit Cable Curl' }).getAttribute('href')).toBe(
      '#/splits/Pull%20A/slot/0-0',
    );
    expect(within(row).getByRole('button', { name: 'Move Cable Curl up' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('says so when there is no such session', async () => {
    show('Legs');
    expect(await screen.findByRole('heading', { name: 'No such session' })).toBeTruthy();
    expect((await screen.findByRole('link', { name: 'Back to Splits' })).getAttribute('href')).toBe('#/splits');
  });

  it('removes an exercise at once, leaving the ask for Delete only', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Cable Curl' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'No exercises yet' })).toBeTruthy());
    expect(screen.getByRole('link', { name: 'Add your first exercise' }).getAttribute('href')).toBe(
      '#/splits/Pull%20A/slot/new-0',
    );
  });

  it('asks before deleting the session, then deletes it', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete Pull A?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(async () => expect(await sessions()).toEqual(['Push A']));
  });

  it('leaves the session alone when the question is cancelled', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete Pull A?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await sessions()).toEqual(['Pull A', 'Push A']);
  });

  it('links to Edit session', async () => {
    show();
    expect((await screen.findByRole('link', { name: 'Edit session' })).getAttribute('href')).toBe(
      '#/splits/Pull%20A/edit',
    );
  });

  it('keeps focus on the moved exercise, even when its Move button becomes disabled', async () => {
    await withMoreSlots();
    show();
    const squatUp = await screen.findByRole('button', { name: 'Move Squat up' });
    squatUp.focus();
    fireEvent.click(squatUp);
    // Squat is now first: its Move up is disabled but stays focusable, and it is still Squat's button.
    await waitFor(() => expect(titles()[0]).toContain('Squat'));
    const up = screen.getByRole('button', { name: 'Move Squat up' });
    expect(up.getAttribute('aria-disabled')).toBe('true');
    await waitFor(() => expect(document.activeElement).toBe(up));
  });

  it('puts focus on the next exercise after one is removed, and on Add when none is left', async () => {
    await withMoreSlots();
    show();
    (await screen.findByRole('button', { name: 'Remove Cable Curl' })).focus();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Cable Curl' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove Squat' })));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Squat' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove Deadlift' })));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Deadlift' }));
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Add your first exercise' })),
    );
  });

  it('leaves every untouched slot and every other session byte for byte as it was', async () => {
    await withMoreSlots();
    const before = (await store.readProgramMd('paul')) ?? '';
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Move Squat up' }));
    await waitFor(() => expect(titles()[0]).toContain('Squat'));
    const after = (await store.readProgramMd('paul')) ?? '';
    const lines = (md: string) => md.split('\n');
    for (const line of lines(before)) expect(lines(after)).toContain(line); // nothing lost or reworded
    expect(lines(after).length).toBe(lines(before).length);
    const push = (md: string) => parseProgram(md).sessions[1];
    expect(push(after)).toEqual(push(before));
    expect(after).toContain('belt on');
  });

  it('puts the last removed exercise back in its place after two removals in a row', async () => {
    await withMoreSlots();
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Cable Curl' }));
    await waitFor(() => expect(titles()).toHaveLength(2));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Squat' }));
    await waitFor(() => expect(titles()).toHaveLength(1));
    const { showToast } = await import('../../../toast');
    const [, action] = vi.mocked(showToast).mock.calls.at(-1) as unknown as [string, { run: () => void }];
    action.run();
    await waitFor(() => expect(titles()).toHaveLength(2));
    expect(titles()[0]).toContain('Squat'); // only the latest removal has an Undo; it returns to its own place
    expect(titles()[1]).toContain('Deadlift');
  });
});
