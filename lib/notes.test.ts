import { describe, expect, it } from 'vitest';
import { formatNote, parseNote, rowNotes, withoutSet } from './notes.ts';

describe('line notes', () => {
  it('splits the exercise note from the numbered set notes at the end', () => {
    const note = parseNote(' — per side; only 2 sets done; set 1: L8 R10; set 3: drop set', 3);
    expect(note.text).toBe('per side; only 2 sets done');
    expect([...note.sets].sort()).toEqual([
      [0, 'L8 R10'],
      [2, 'drop set'],
    ]);
  });

  it('leaves a coach note that only mentions a set as the exercise note', () => {
    expect(parseNote('belt; set 2 after walking the gym', 2).sets.size).toBe(0);
  });

  it('writes what it reads, on one line, with no ";" inside a set note', () => {
    const written = formatNote({ text: 'slow\n eccentric', sets: new Map([[1, 'grip; straps']]) });
    expect(written).toBe(' — slow eccentric; set 2: grip, straps');
    expect(parseNote(written, 2).sets.get(1)).toBe('grip, straps');
    expect(formatNote({ text: '  ', sets: new Map() })).toBe('');
  });

  it('keeps a "set N:" it can\'t place in the exercise note: a repeated number, or one past the sets', () => {
    expect(parseNote('set 1: warm up; set 1: seat 4', 2)).toEqual({
      text: 'set 1: warm up',
      sets: new Map([[0, 'seat 4']]),
    });
    expect(parseNote('set 3: add weight', 1)).toEqual({ text: 'set 3: add weight', sets: new Map() });
  });

  it("drops a deleted set's note and moves the later ones up", () => {
    const left = withoutSet(parseNote('set 1: a; set 2: b; set 3: c', 3), 1);
    expect([...left.sets]).toEqual([
      [0, 'a'],
      [1, 'c'],
    ]);
  });

  it("numbers set notes across an exercise's lines", () => {
    const set = { load: '1', reps: '1' };
    const lines = [
      { exercise: 'Curl', sets: [set, set], note: 'set 2: a' },
      { exercise: 'Press', sets: [set], note: 'other' },
      { exercise: 'Curl', sets: [set], note: 'tired; set 1: b' },
    ];
    expect(rowNotes(lines, 'Curl')).toEqual({ exercise: 'tired', sets: { 1: 'a', 2: 'b' } });
    expect(rowNotes(lines, 'Row')).toBeUndefined();
  });
});
