import { describe, expect, it } from 'vitest';
import { editText, isEdit } from './editText';
import type { CardDetail } from './items';

const slot = (exercise: string, sets: string, rpe = '', notes = '') => ({ exercise, sets, rpe, notes, section: '' });
const pullA: CardDetail = {
  kind: 'session',
  resolved: {},
  ambiguous: [],
  nameTaken: false,
  before: {
    name: 'Pull A',
    description: '',
    inRotation: true,
    slots: [
      slot('Lat Pulldown', '3 x 6–10', '10', 'Set 3 after rest'),
      slot('Cable Curl', '2 x 8-10'),
      slot('Pull-up', '3 x AMRAP'),
    ],
  },
};
const upsert = (input: object) => [{ tool: 'upsert_session', input }];
const ex = (exercise: string, sets: number, min: number, max: number, extra = {}) => ({
  exercise,
  sets,
  reps: { min, max },
  ...extra,
});

describe('isEdit', () => {
  it('is one session edit or rotation change', () => {
    expect(isEdit(upsert({}))).toBe(true);
    expect(isEdit([{ tool: 'set_rotation', input: {} }])).toBe(true);
    expect(isEdit([{ tool: 'log_sets', input: {} }])).toBe(false);
    expect(isEdit([...upsert({}), ...upsert({})])).toBe(false);
  });
});

describe('editText: a session', () => {
  it('lists the line out and the line in, and leaves the slots that stay out', () => {
    const text = editText(
      upsert({
        session: 'Pull A',
        name: 'Pull A',
        exercises: [
          ex('Lat Pulldown', 3, 6, 10, { rpe: '10', notes: 'Set 3 after rest' }),
          ex('Hammer Curl', 2, 8, 10),
          ex('Pull-up', 3, 8, 8),
        ],
      }),
      [pullA],
    );
    expect(text.title).toBe('Change Pull A?');
    expect(text.lines).toEqual([
      { sign: 'remove', text: 'Cable Curl · 2 x 8-10' },
      { sign: 'remove', text: 'Pull-up · 3 x AMRAP' },
      { sign: 'add', text: 'Hammer Curl · 2 x 8–10' },
      { sign: 'add', text: 'Pull-up · 3 x 8' },
    ]);
  });

  it('shows sets text it cannot write as the file has it, and says it is replaced', () => {
    const text = editText(upsert({ session: 'Pull A', name: 'Pull A', exercises: [ex('Pull-up', 3, 8, 8)] }), [pullA]);
    expect(text.lines).toContainEqual({ sign: 'remove', text: 'Pull-up · 3 x AMRAP' });
    expect(text.notes).toContain("Sets the AI coach can't write, like 5+ or AMRAP, become the sets and reps shown.");
  });

  it('shows the RPE and notes a call drops', () => {
    const text = editText(upsert({ session: 'Pull A', name: 'Pull A', exercises: [ex('Lat Pulldown', 3, 6, 10)] }), [
      pullA,
    ]);
    expect(text.lines[0]).toEqual({ sign: 'remove', text: 'Lat Pulldown · 3 x 6–10 · RPE 10 · Set 3 after rest' });
    expect(text.lines).toContainEqual({ sign: 'add', text: 'Lat Pulldown · 3 x 6–10' });
  });

  it('shows a rename, and that the rotation still has the old name', () => {
    const text = editText(upsert({ session: 'Pull A', name: 'Pull B' }), [pullA]);
    expect(text.lines).toEqual([
      { sign: 'remove', text: 'Name: Pull A' },
      { sign: 'add', text: 'Name: Pull B' },
    ]);
    expect(text.notes).toEqual(['The rotation still says Pull A.']);
  });

  it('adds a new session', () => {
    const text = editText(upsert({ name: 'Legs', exercises: [ex('Squat', 3, 5, 5)] }), [
      { kind: 'session', resolved: {}, ambiguous: [], nameTaken: false, before: null },
    ]);
    expect(text.title).toBe('Add Legs to the split?');
    expect(text.lines).toEqual([{ sign: 'add', text: 'Squat · 3 x 5' }]);
  });

  it('says so when nothing in the file would change', () => {
    const text = editText(upsert({ session: 'Pull A', name: 'Pull A' }), [pullA]);
    expect(text.lines).toEqual([]);
    expect(text.notes).toEqual(['Nothing in the file would change.']);
  });

  it('asks the bare question when the split could not be read', () => {
    expect(editText(upsert({ session: 'Pull A', name: 'Pull A' }), undefined)).toEqual({
      title: 'Change the split?',
      lines: [],
      notes: [],
    });
  });

  it('has nothing to compare for a session the file no longer has', () => {
    const text = editText(upsert({ session: 'Legs', name: 'Legs', exercises: [ex('Squat', 3, 5, 5)] }), [
      { kind: 'session', resolved: {}, ambiguous: [], nameTaken: false, before: null },
    ]);
    expect(text).toEqual({
      title: 'Change Legs?',
      lines: [],
      notes: ["Legs isn't a session of this split, so Apply would fail."],
    });
  });
});

describe('editText: what Apply would refuse', () => {
  it('flags an exercise it cannot find and a session name that is taken', () => {
    const lost = { ...(pullA as object), nameTaken: true } as CardDetail;
    const text = editText(upsert({ session: 'Pull A', name: 'Push A', exercises: [ex('Zercher Curl', 2, 8, 10)] }), [
      lost,
    ]);
    expect(text.notes).toContain("Zercher Curl isn't in your exercises, so Apply would fail.");
    expect(text.notes).toContain('A session called Push A already exists, so Apply would fail.');
  });

  it('says an exercise that matches several is ambiguous, not missing', () => {
    const vague = { ...(pullA as object), ambiguous: ['curl'] } as CardDetail;
    const text = editText(upsert({ session: 'Pull A', name: 'Pull A', exercises: [ex('Curl', 2, 8, 10)] }), [vague]);
    expect(text.notes).toContain('Curl matches more than one exercise, so Apply would fail. Say which one you mean.');
    expect(text.notes.join()).not.toContain("isn't in your exercises");
  });

  it('flags a rotation name the split lacks', () => {
    const detail: CardDetail = {
      kind: 'rotation',
      before: ['Pull A'],
      after: ['Pull A', 'Legs'],
      nextBefore: 'Pull A',
      nextAfter: 'Pull A',
      unknown: ['Legs'],
    };
    expect(editText([{ tool: 'set_rotation', input: {} }], [detail]).notes[0]).toBe(
      "Legs isn't a session of this split, so Apply would fail.",
    );
  });
});

describe('editText: the rotation', () => {
  const rotation = (after: string[], nextAfter: string | null): CardDetail => ({
    kind: 'rotation',
    before: ['Pull A', 'Push A', 'Legs'],
    after,
    nextBefore: 'Push A',
    nextAfter,
    unknown: [],
  });
  const call = [{ tool: 'set_rotation', input: { sessions: [] } }];

  it('shows the order before and after, and that next up stays', () => {
    const text = editText(call, [rotation(['Pull A', 'Legs', 'Push A'], 'Push A')]);
    expect(text.title).toBe('Change the rotation?');
    expect(text.lines).toEqual([
      { sign: 'remove', text: 'Pull A → Push A → Legs' },
      { sign: 'add', text: 'Pull A → Legs → Push A' },
    ]);
    expect(text.notes).toEqual(['Next up stays Push A.']);
  });

  it('says when next up changes', () => {
    expect(editText(call, [rotation(['Legs', 'Pull A', 'Push A'], 'Legs')]).notes).toEqual([
      'Next up changes from Push A to Legs.',
    ]);
  });

  it('says so when the rotation would be the same, and names an empty one', () => {
    expect(editText(call, [rotation(['Pull A', 'Push A', 'Legs'], 'Push A')]).notes).toEqual([
      'Nothing in the file would change.',
    ]);
    expect(editText(call, [rotation([], null)]).lines[1]?.text).toBe('No order: the sessions come round as listed');
  });
});
