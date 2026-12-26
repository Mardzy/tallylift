import { describe, expect, it } from 'vitest';
import { actionText } from './actionText';
import type { ChatItem } from './items';

type Action = Extract<ChatItem, { kind: 'action' }>;
const item = (over: Partial<Action>): Action => ({
  key: 'k',
  kind: 'action',
  tool: 'log_sets',
  input: {},
  action: 'a1',
  files: [],
  units: 'metric',
  today: '2026-12-22',
  undone: false,
  ...over,
});

describe('actionText', () => {
  it('logs a set with its place and the unit', () => {
    const value = { date: '2026-12-22', exercise: 'Bench Press', first: 3, sets: [{ load: '80', reps: '8' }] };
    expect(actionText(item({ value }))).toEqual({
      text: 'Logged Bench Press 80 kg × 8, set 3',
      undoName: 'Bench Press 80 kg × 8',
    });
  });

  it('reads in pounds for an imperial person', () => {
    const value = { date: '2026-12-22', exercise: 'Bench Press', first: 1, sets: [{ load: '175', reps: '5' }] };
    expect(actionText(item({ value, units: 'imperial' })).text).toBe('Logged Bench Press 175 lb × 5, set 1');
  });

  it('names the day a plan moved from, on a start or a swap (#878)', () => {
    const value = { session: 'Push A', movedFrom: '2026-12-24' };
    for (const tool of ['start_session', 'swap_session'])
      expect(actionText(item({ tool, value })).text).toMatch(/^Started Push A, moved from .*24/);
    expect(actionText(item({ tool: 'swap_session', value: { session: 'Push A' } })).text).not.toContain('Push A');
  });

  it('lists several sets with their range', () => {
    const value = {
      exercise: 'Lat Pulldown',
      first: 2,
      sets: [
        { load: '50', reps: '10' },
        { load: '50', reps: '7' },
      ],
    };
    expect(actionText(item({ value })).text).toBe('Logged Lat Pulldown 50 kg × 10, 50 kg × 7, sets 2–3');
  });

  it('keeps bodyweight loads as typed', () => {
    const value = {
      exercise: 'Pull-up',
      first: 1,
      sets: [
        { load: 'BW', reps: '8' },
        { load: 'BW+10', reps: '6' },
      ],
    };
    expect(actionText(item({ value })).text).toBe('Logged Pull-up BW × 8, BW+10 kg × 6, sets 1–2');
  });

  it('shows before → after for an edit', () => {
    const value = {
      exercise: 'Bench Press',
      set: 3,
      before: { load: '80', reps: '8' },
      after: { load: '82.5', reps: '8' },
    };
    expect(actionText(item({ tool: 'edit_set', value, units: 'imperial' })).text).toBe(
      'Changed Bench Press set 3: 80 lb × 8 → 82.5 lb × 8',
    );
  });

  it('says what a delete removed', () => {
    const value = { exercise: 'Bench Press', set: 2, deleted: { load: '80', reps: '8' } };
    expect(actionText(item({ tool: 'delete_set', value })).text).toBe('Deleted Bench Press set 2: 80 kg × 8');
  });

  it('reads a bodyweight entry in the person units, today or on its date', () => {
    const add = item({ tool: 'add_bodyweight', input: { date: '2026-12-22', value: 82.4 } });
    expect(actionText(add)).toEqual({ text: 'Added bodyweight 82.4 kg, today', undoName: 'bodyweight 82.4 kg' });
    const edit = item({
      tool: 'edit_entry',
      input: { kind: 'bodyweight', date: '2026-12-20', value: 180 },
      units: 'imperial',
    });
    expect(actionText(edit).text).toBe('Changed bodyweight to 180 lb, 2026-12-20');
  });

  it('reads measurements with their names and the length unit', () => {
    const input = { date: '2026-12-22', values: [{ name: 'waist', value: 86 }] };
    expect(actionText(item({ tool: 'add_measurement', input })).text).toBe('Added waist 86 cm, today');
    expect(actionText(item({ tool: 'add_measurement', input, units: 'imperial' })).text).toBe(
      'Added waist 86 in, today',
    );
  });

  it('names a deleted entry', () => {
    const input = { kind: 'measurements', date: '2026-12-20' };
    expect(actionText(item({ tool: 'delete_entry', input })).text).toBe('Deleted measurements, 2026-12-20');
  });

  it('falls back to the plain line when the result lacks what the line needs', () => {
    expect(actionText(item({ tool: 'log_sets', value: undefined })).text).toBe('Changed your data');
    expect(actionText(item({ tool: 'log_sets', value: { exercise: 'Bench Press', sets: [] } })).text).toBe(
      'Changed your data',
    );
    expect(actionText(item({ tool: 'edit_set', value: {} })).text).toBe('Changed your data');
  });

  it('falls back to a plain line for a tool it does not know', () => {
    expect(actionText(item({ tool: 'brand_new', input: {} }))).toEqual({
      text: 'Changed your data',
      undoName: 'last change',
    });
  });

  it('gives a card of several writes applied together one line and one Undo name (#180)', () => {
    expect(actionText(item({ tool: 'proposal', input: 'p1', value: [{}, {}, {}] }))).toEqual({
      text: '3 changes applied',
      undoName: '3 changes',
    });
  });

  it('names a session edit and a rotation change', () => {
    expect(actionText(item({ tool: 'upsert_session', value: { session: 'Pull A', added: false } }))).toEqual({
      text: 'Changed Pull A',
      undoName: 'Pull A',
    });
    expect(actionText(item({ tool: 'upsert_session', value: { session: 'Legs', added: true } })).text).toBe(
      'Added Legs to the split',
    );
    expect(actionText(item({ tool: 'set_rotation', value: { rotation: ['Push A'] } }))).toEqual({
      text: 'Changed the rotation',
      undoName: 'rotation',
    });
  });
});
