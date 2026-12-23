import { describe, expect, it } from 'vitest';
import { deleteText, isDelete, setOutText } from './deleteText';
import type { DeleteDetail, ProposalCall } from './items';

const set = (input: object): ProposalCall => ({ tool: 'delete_set', input });
const found = (...details: (DeleteDetail | null)[]) => details;

describe('isDelete', () => {
  it('is true for every tool that removes something, false for the rest', () => {
    for (const tool of ['delete_set', 'delete_split', 'delete_entry', 'delete_exercise']) {
      expect(isDelete([{ tool, input: {} }])).toBe(true);
    }
    for (const tool of ['log_sets', 'edit_set', 'start_session', 'archive_exercise']) {
      expect(isDelete([{ tool, input: {} }])).toBe(false);
    }
  });
});

describe('setOutText', () => {
  it('reads a set as the person does', () => {
    expect(setOutText({ load: 50, unit: 'kg', reps: 7 })).toBe('50 kg × 7');
    expect(setOutText({ bodyweight: true, load: 10, unit: 'lb', reps: 8 })).toBe('BW+10 lb × 8');
    expect(setOutText({ bodyweight: true, reps: 12 })).toBe('BW × 12');
  });
});

describe('deleteText', () => {
  it('names the set: exercise, weight × reps and the date', () => {
    const call = set({ date: '2026-12-11', exercise: 'underhand lat pulldown', set: 3 });
    const detail: DeleteDetail = {
      kind: 'set',
      exercise: 'Underhand Lat Pulldown',
      set: { load: 50, unit: 'kg', reps: 7 },
    };
    expect(deleteText([call], found(detail), '2026-12-11')).toEqual({
      title: 'Delete set 3?',
      lines: ['Underhand Lat Pulldown: 50 kg × 7, today.'],
    });
    expect(deleteText([call], found(detail), '2026-12-12').lines).toEqual([
      'Underhand Lat Pulldown: 50 kg × 7, 2026-12-11.',
    ]);
  });

  it('still names the set when the lookup found nothing', () => {
    expect(deleteText([set({ exercise: 'Cable Curl', set: 2 })], found(null), '2026-12-11')).toEqual({
      title: 'Delete set 2?',
      lines: ['Cable Curl, today.'],
    });
  });

  it('names the split and its sessions', () => {
    const detail: DeleteDetail = { kind: 'split', title: 'Upper lower', sessions: ['Upper', 'Lower'] };
    expect(deleteText([{ tool: 'delete_split', input: { split: 'upper' } }], found(detail), '')).toEqual({
      title: 'Delete the Upper lower split?',
      lines: ["A saved split, not the one you're on. Past logs keep its sessions.", 'Sessions: Upper, Lower.'],
    });
  });

  it('names an exercise', () => {
    expect(deleteText([{ tool: 'delete_exercise', input: { exercise: 'Zercher' } }], undefined, '').title).toBe(
      'Delete Zercher?',
    );
  });

  it('names a measurement entry by its one value, and a bodyweight entry by its day', () => {
    const waist: DeleteDetail = { kind: 'measurements', unit: 'cm', values: [{ name: 'waist', value: 86 }] };
    const entry = (kind: string, date: string): ProposalCall => ({ tool: 'delete_entry', input: { kind, date } });
    expect(deleteText([entry('measurements', '2026-12-11')], found(waist), '2026-12-11')).toEqual({
      title: "Delete today's waist?",
      lines: ['86 cm, today.'],
    });
    const weight: DeleteDetail = { kind: 'weight', value: 82.4, unit: 'kg' };
    expect(deleteText([entry('bodyweight', '2026-12-04')], found(weight), '2026-12-11')).toEqual({
      title: 'Delete the bodyweight on 2026-12-04?',
      lines: ['82.4 kg, 2026-12-04.'],
    });
    const both: DeleteDetail = {
      kind: 'measurements',
      unit: 'cm',
      values: [
        { name: 'waist', value: 86 },
        { name: 'hips', value: 95 },
      ],
    };
    expect(deleteText([entry('measurements', '2026-12-11')], found(both), '2026-12-11').lines).toEqual([
      'waist 86 cm, hips 95 cm, today.',
    ]);
  });

  it('lists several deletes on one card', () => {
    const text = deleteText(
      [
        { tool: 'delete_split', input: { split: 'A' } },
        { tool: 'delete_exercise', input: { exercise: 'Zercher' } },
      ],
      undefined,
      '',
    );
    expect(text.title).toBe('Make 2 changes, with deletes?');
    expect(text.lines).toEqual(['+ Delete the A split', '+ Delete Zercher']);
  });
});
