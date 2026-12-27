// Notes on sets and exercises (#964): written in the coach plugin's line-note format, kept on the right set.
import { describe, expect, test } from 'vitest';
import { noteAt, setNoteInLog, updateSetInLog } from '../lib/log-set.ts';
import { StaleLogError } from '../lib/store/fs-store.ts';
import { coachLogErrors, storeOver } from './store-helpers.ts';

const day = (actual: string) => `---\ndate: 2026-12-10\nsession: Pull A\nstatus: done\n---\n\n## Actual\n${actual}\n`;
const LOG = 'athletes/sam/log/2026-12-10.md';

describe('setNoteInLog', () => {
  test('writes an exercise note and a set note the coach accepts, and removes them again', () => {
    const plain = day('- Curl: 20x10, 17.5x8');
    const noted = setNoteInLog(setNoteInLog(plain, 'Curl', null, 'felt strong'), 'Curl', 1, 'L8 R10');
    expect(noted).toBe(day('- Curl: 20x10, 17.5x8 — felt strong; set 2: L8 R10'));
    expect(coachLogErrors(noted)).toEqual([]);
    expect(noteAt(noted, 'Curl', 1)).toBe('L8 R10');
    expect(setNoteInLog(setNoteInLog(noted, 'Curl', 1, ''), 'Curl', null, '')).toBe(plain);
  });

  test('an unchanged note leaves a hand-written line as it was', () => {
    const text = day('- Curl: 20x10,17.5x8 - felt strong');
    expect(setNoteInLog(text, 'Curl', null, 'felt strong')).toBe(text);
  });

  test('keeps a miss marker before the note, and counts sets across lines', () => {
    const text = day('- Curl: 20x10 (miss: 2nd at 20x2)\n- Curl: 17.5x8');
    const noted = setNoteInLog(setNoteInLog(text, 'Curl', 0, 'a'), 'Curl', 1, 'b');
    expect(noted).toBe(day('- Curl: 20x10 (miss: 2nd at 20x2) — set 1: a\n- Curl: 17.5x8 — set 1: b'));
    expect(coachLogErrors(noted)).toEqual([]);
  });

  test('a deleted set takes its note, and later notes follow their sets; an edit keeps them', () => {
    const text = day('- Curl: 20x10, 17.5x8, 15x6 — set 1: a; set 2: b; set 3: c');
    expect(updateSetInLog(text, 'Curl', 1, null)).toBe(day('- Curl: 20x10, 15x6 — set 1: a; set 2: c'));
    expect(updateSetInLog(text, 'Curl', 1, { load: '18', reps: '8' })).toContain('set 2: b');
  });

  test('deleting the only set of a line keeps the exercise note on the line that is left', () => {
    const text = day('- Curl: 20x10 (miss: 2nd at 20x2) — felt strong\n- Curl: 17.5x8');
    expect(updateSetInLog(text, 'Curl', 0, null)).toBe(day('- Curl: 17.5x8 — felt strong'));
  });

  test('hand-written "set N:" text is never dropped by another note', () => {
    const repeated = day('- Curl: 20x10, 17.5x8 — set 1: warm up; set 1: seat 4');
    expect(setNoteInLog(repeated, 'Curl', 1, 'x')).toContain('set 1: warm up; set 1: seat 4; set 2: x');
    const past = day('- Curl: 20x10 — set 3: add weight next time');
    expect(noteAt(past, 'Curl', null)).toBe('set 3: add weight next time');
  });

  test('a typed exercise note that looks like a set note stays the exercise note', () => {
    const noted = setNoteInLog(day('- Curl: 20x10 — set 1: a'), 'Curl', null, 'set 1: slow');
    expect(noteAt(noted, 'Curl', null)).toBe('set 1 - slow');
    expect(noteAt(noted, 'Curl', 0)).toBe('a');
  });

  test('the store refuses when the note changed since the page read it', async () => {
    const { fs, store } = storeOver({ [LOG]: day('- Curl: 20x10 — by the coach') });
    await expect(store.setNote('sam', '2026-12-10', 'Curl', null, 'mine', '')).rejects.toBeInstanceOf(StaleLogError);
    expect(await fs.readText(LOG)).toContain('by the coach');
    await store.setNote('sam', '2026-12-10', 'Curl', null, 'mine', 'by the coach');
    expect(await fs.readText(LOG)).toBe(day('- Curl: 20x10 — mine'));
  });
});
