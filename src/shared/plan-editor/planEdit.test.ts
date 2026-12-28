import { describe, expect, it } from 'vitest';
import type { PlanSession } from '../../../lib/templates';
import {
  editSlot,
  move,
  newSlot,
  removeAt,
  rotationIssues,
  sessionIssues,
  shownIssues,
  splitIssues,
  unknownEntries,
} from './planEdit';

const session: PlanSession = {
  name: 'Push',
  description: '',
  slots: [
    { exercise: 'Bench Press', sets: 3, reps: [5, 8], kg: 60 },
    { exercise: 'Dips', sets: 3, reps: [8, 12], kg: 0 },
  ],
};

describe('move', () => {
  it('swaps with the neighbour', () => expect(move([1, 2, 3], 1, -1)).toEqual([2, 1, 3]));
  it('stays put at either end', () => {
    expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
    expect(move([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
  });
});

describe('removeAt', () => {
  it('drops one item', () => expect(removeAt(['a', 'b', 'c'], 1)).toEqual(['a', 'c']));
});

describe('newSlot', () => {
  it("starts at the exercise's placeholder weight", () => expect(newSlot('Romanian Deadlift').kg).toBe(45));
  it('starts a bodyweight exercise at 0', () => {
    expect(newSlot('Push-Up').kg).toBe(0);
    expect(newSlot('Plank').kg).toBe(0);
  });
  it('starts at 20 kg when the exercise has no placeholder', () => expect(newSlot('Barbell Squat').kg).toBe(20));
});

describe('editSlot', () => {
  it('changes only the one slot', () => {
    const out = editSlot(session, 1, { sets: 4 });
    expect(out.slots.map(s => s.sets)).toEqual([3, 4]);
    expect(session.slots[1]?.sets).toBe(3);
  });
});

describe('sessionIssues', () => {
  it('is empty for a good session', () => expect(sessionIssues(session)).toEqual([]));
  it('says a session with no exercises is empty, and ignores the rotation', () => {
    expect(sessionIssues({ ...session, slots: [] })).toEqual([{ code: 'session-empty', params: { name: 'Push' } }]);
  });
  it('flags a missing name', () => {
    expect(sessionIssues({ ...session, name: ' ' }).map(i => i.code)).toEqual(['session-name-missing']);
  });
});

describe('splitIssues', () => {
  it('puts name issues apart from the rest', () => {
    const out = splitIssues([
      { code: 'session-name-duplicate', params: { name: 'Push' } },
      { code: 'session-empty', params: { name: 'Push' } },
    ]);
    expect(out.name.map(i => i.code)).toEqual(['session-name-duplicate']);
    expect(out.other.map(i => i.code)).toEqual(['session-empty']);
  });
});

describe('shownIssues', () => {
  it('shows an issue found twice once', () => {
    const dup = { code: 'session-name-duplicate', params: { name: 'Push' } } as const;
    expect(shownIssues(session, [dup, dup]).name).toEqual([dup]);
  });
});

describe('rotationIssues', () => {
  it('is empty for a rotation of known sessions, in any case, with repeats', () => {
    expect(rotationIssues(['Push', 'pull', 'Push'], ['Push', 'Pull'])).toEqual([]);
  });
  it('flags an empty rotation', () => {
    expect(rotationIssues([], ['Push']).map(i => i.code)).toEqual(['rotation-empty']);
  });
  it('flags a session that does not exist, once', () => {
    expect(rotationIssues(['Legs', 'Arms'], ['Push']).map(i => i.code)).toEqual(['rotation-unknown-session']);
  });
});

describe('unknownEntries', () => {
  it('lists the positions that name no session, in any case', () => {
    expect(unknownEntries(['Push', 'Arms', 'pull', 'Legs'], ['Push', 'Pull'])).toEqual([1, 3]);
  });
});
