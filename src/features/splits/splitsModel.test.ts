import { describe, expect, it } from 'vitest';
import { parseProgram, setSession, type ProgramSession } from '../../../lib/program';
import {
  applySessionOrder,
  copyName,
  exerciseCount,
  exerciseLine,
  firstLine,
  flatSlots,
  moved,
  parseSlotAddress,
  rotationChain,
  sameList,
  savedName,
  slotAtAddress,
  slotParts,
  swapSlots,
  withSlotAt,
  withSlotSaved,
  withoutSlot,
} from './splitsModel';

const MD = `# Program: Mine

## Meta
- rotation: A → B

## Sessions
### A
| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Cable Curl | 2 x 8 | | |
| Squat | 3 x 5 | | |

### B
| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Row | 3 x 8 | | |

### C
`;
const sessions = parseProgram(MD).sessions;

describe('splitsModel', () => {
  it('counts the exercises of a session and lists their names', () => {
    expect(exerciseCount(sessions[0] as ProgramSession)).toBe(2);
    expect(exerciseCount(sessions[2] as ProgramSession)).toBe(0);
    expect(exerciseLine(sessions[0] as ProgramSession, { Squat: { name: 'Back squat' } } as never)).toBe(
      'Cable Curl · Back squat',
    );
  });

  it('writes the rotation as a chain', () => {
    expect(rotationChain(['A', 'B'])).toBe('A → B');
    expect(rotationChain([])).toBe('');
  });

  it('moves one item one place and stops at the ends', () => {
    expect(moved(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
    expect(moved(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moved(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
  });

  it('compares lists', () => {
    expect(sameList(['a'], ['a'])).toBe(true);
    expect(sameList(['a'], ['b'])).toBe(false);
    expect(sameList(['a'], [])).toBe(false);
  });

  it('puts the sessions in the order given', () => {
    const out = parseProgram(applySessionOrder(MD, ['C', 'A', 'B']));
    expect(out.sessions.map(s => s.name)).toEqual(['C', 'A', 'B']);
    expect(out.sessions[1]?.sections[0]?.slots).toHaveLength(2);
  });

  it('leaves the order alone for a name it does not find', () => {
    const out = parseProgram(applySessionOrder(MD, ['Nope', 'A']));
    expect(out.sessions.map(s => s.name)).toEqual(['A', 'B', 'C']);
  });

  it('names a saved split by its title, else its file', () => {
    expect(savedName({ file: 'x.md', program: parseProgram(MD) })).toBe('Mine');
    expect(savedName({ file: 'x.md', program: { ...parseProgram(MD), title: '' } })).toBe('x.md');
  });

  it('lists the slots of a session as one ordered list', () => {
    const flat = flatSlots(sessions[0] as ProgramSession);
    expect(flat.map(f => [f.si, f.ki, f.slot.exercise])).toEqual([
      [0, 0, 'Cable Curl'],
      [0, 1, 'Squat'],
    ]);
  });

  it('swaps a slot with its neighbour and stops at the ends', () => {
    const s = sessions[0] as ProgramSession;
    expect(flatSlots(swapSlots(s, 0, 1)).map(f => f.slot.exercise)).toEqual(['Squat', 'Cable Curl']);
    expect(swapSlots(s, 0, -1)).toBe(s);
    expect(swapSlots(s, 1, 1)).toBe(s);
  });

  it('takes a slot out and puts it back where it was', () => {
    const s = sessions[0] as ProgramSession;
    const slot = flatSlots(s)[0]!.slot;
    const without = withoutSlot(s, 0, 0);
    expect(flatSlots(without).map(f => f.slot.exercise)).toEqual(['Squat']);
    expect(withSlotAt(without, 0, 0, slot, s.sections[0]!.name)).toEqual(s);
    expect(flatSlots(s)).toHaveLength(2);
  });

  it('names a copy, counting up while the name is taken', () => {
    expect(copyName('A', ['A', 'B'])).toBe('A copy');
    expect(copyName('A', ['A', 'a copy'])).toBe('A copy 2');
    expect(copyName('A', ['A', 'A copy', 'a copy 2'])).toBe('A copy 3');
  });

  it('trims the parts of a slot and takes the first line of a text', () => {
    expect(slotParts({ exercise: 'x', sets: ' 3 x 5 ', rpe: '', notes: ' slow ' })).toEqual({
      sets: '3 x 5',
      rpe: '',
      notes: 'slow',
    });
    expect(firstLine('one\ntwo')).toBe('one');
    expect(firstLine('')).toBe('');
  });
});

describe('slot addresses', () => {
  const slot = (exercise: string) => ({ exercise, sets: '3 x 5', rpe: '', notes: '' });
  const session = {
    name: 'A',
    description: '',
    extra: '',
    sections: [
      { name: '', slots: [slot('a'), slot('b')] },
      { name: 'Finisher', slots: [slot('c')] },
    ],
  } as ProgramSession;

  it('reads new-N as an add and N-M as an edit, and nothing else', () => {
    expect(parseSlotAddress('new-1')).toEqual({ si: 1, ki: null });
    expect(parseSlotAddress('1-0')).toEqual({ si: 1, ki: 0 });
    expect(parseSlotAddress('new')).toBeNull();
    expect(parseSlotAddress('1-x')).toBeNull();
  });

  it('finds the slot an address edits, null for an add, undefined for nothing', () => {
    expect(slotAtAddress(session, { si: 1, ki: 0 })?.exercise).toBe('c');
    expect(slotAtAddress(session, { si: 1, ki: null })).toBeNull();
    expect(slotAtAddress(session, { si: 0, ki: 5 })).toBeUndefined();
    expect(slotAtAddress(session, { si: 4, ki: null })).toBeUndefined();
  });

  it('saves in place for an edit, and at the end of its section for an add', () => {
    expect(withSlotSaved(session, { si: 0, ki: 1 }, slot('z')).sections[0]!.slots.map(s => s.exercise)).toEqual([
      'a',
      'z',
    ]);
    expect(withSlotSaved(session, { si: 1, ki: null }, slot('z')).sections[1]!.slots.map(s => s.exercise)).toEqual([
      'c',
      'z',
    ]);
    expect(session.sections[0]!.slots).toHaveLength(2); // the original is untouched
  });

  it('adds to a session with no sections yet', () => {
    const bare = { ...session, sections: [] } as ProgramSession;
    expect(withSlotSaved(bare, { si: 0, ki: null }, slot('z')).sections[0]!.slots).toHaveLength(1);
  });
});

describe('undo of the last exercise (#922)', () => {
  const md =
    '# Program: S\n\n## Sessions\n\n### A\n\n| Exercise | Sets x Reps | Target RPE | Notes |\n|---|---|---|---|\n| Curl | 2 x 8 | 9 | Flat bar |\n';
  const read = (text: string) => parseProgram(text).sessions[0]!;

  it('puts it back after the empty section is gone from the file', () => {
    const before = read(md);
    const emptied = setSession(md, 'A', withoutSlot(before, 0, 0));
    expect(read(emptied).sections).toEqual([]);
    const restored = setSession(emptied, 'A', withSlotAt(read(emptied), 0, 0, before.sections[0]!.slots[0]!, ''));
    expect(read(restored)).toEqual(before);
  });

  it('goes back into its own section when two share a name', () => {
    const slot = read(md).sections[0]!.slots[0]!;
    const named = (...exercises: string[]) => ({
      name: 'Superset',
      slots: exercises.map(e => ({ ...slot, exercise: e })),
    });
    const before = { ...read(md), sections: [named('A', 'B'), named('C', 'D')] };
    const removed = before.sections[1]!.slots[0]!;
    expect(withSlotAt(withoutSlot(before, 1, 0), 1, 0, removed, 'Superset')).toEqual(before);
  });
});
