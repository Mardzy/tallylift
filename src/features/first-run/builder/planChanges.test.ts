import { describe, expect, it } from 'vitest';
import type { Plan } from '../../../../lib/templates';
import {
  addSession,
  duplicateNameIssues,
  duplicateSession,
  removeSession,
  replaceSession,
  uniqueName,
} from './planChanges';

const slot = { exercise: 'Bench Press', sets: 3, reps: [8, 12] as [number, number], kg: 40 };
const plan: Plan = {
  name: 'Mine',
  description: '',
  rotation: ['Push', 'Pull', 'Push'],
  sessions: [
    { name: 'Push', description: '', slots: [slot] },
    { name: 'Pull', description: '', slots: [] },
  ],
};

describe('uniqueName', () => {
  it('numbers a name that is taken, ignoring case', () => {
    expect(uniqueName(plan, 'Legs')).toBe('Legs');
    expect(uniqueName(plan, 'push')).toBe('push 2');
    expect(uniqueName(addSession(plan, 'New'), 'New')).toBe('New 2');
  });
});

describe('replaceSession', () => {
  it('renaming a session renames it in the rotation, every place', () => {
    const next = replaceSession(plan, 0, { ...plan.sessions[0]!, name: 'Upper' });
    expect(next.sessions.map(s => s.name)).toEqual(['Upper', 'Pull']);
    expect(next.rotation).toEqual(['Upper', 'Pull', 'Upper']);
  });
  it('editing the exercises leaves the rotation alone', () => {
    const next = replaceSession(plan, 1, { ...plan.sessions[1]!, slots: [slot] });
    expect(next.rotation).toBe(plan.rotation);
    expect(next.sessions[1]?.slots).toHaveLength(1);
  });
  it('leaves the rotation alone while another session has the same name', () => {
    const twins: Plan = { ...plan, sessions: [plan.sessions[0]!, { ...plan.sessions[1]!, name: 'Push' }] };
    const next = replaceSession(twins, 0, { ...twins.sessions[0]!, name: 'Upper' });
    expect(next.sessions.map(s => s.name)).toEqual(['Upper', 'Push']);
    expect(next.rotation).toBe(twins.rotation);
  });
  it('ignores a session that is not there', () => {
    expect(replaceSession(plan, 5, plan.sessions[0]!)).toBe(plan);
  });
});

describe('addSession', () => {
  it('adds an empty session that comes up last', () => {
    const next = addSession(plan, 'New session');
    expect(next.sessions.at(-1)).toEqual({ name: 'New session', description: '', slots: [] });
    expect(next.rotation.at(-1)).toBe('New session');
  });
});

describe('duplicateSession', () => {
  it('copies the exercises just after the original and after its last place in the rotation', () => {
    const next = duplicateSession(plan, 0, 'copy');
    expect(next.sessions.map(s => s.name)).toEqual(['Push', 'Push copy', 'Pull']);
    expect(next.rotation).toEqual(['Push', 'Pull', 'Push', 'Push copy']);
    expect(next.sessions[1]?.slots[0]).toEqual(slot);
    expect(next.sessions[1]?.slots[0]).not.toBe(slot);
  });
  it('numbers a copy of a copy', () => {
    const once = duplicateSession(plan, 0, 'copy');
    expect(duplicateSession(once, 0, 'copy').sessions[1]?.name).toBe('Push copy 2');
  });
});

describe('removeSession', () => {
  it('takes the session out of the rotation, every place', () => {
    const next = removeSession(plan, 0);
    expect(next.sessions.map(s => s.name)).toEqual(['Pull']);
    expect(next.rotation).toEqual(['Pull']);
  });
  it('keeps the rotation places of another session that has the same name', () => {
    const twins: Plan = { ...plan, sessions: [plan.sessions[0]!, { ...plan.sessions[0]! }, plan.sessions[1]!] };
    const next = removeSession(twins, 1);
    expect(next.sessions).toHaveLength(2);
    expect(next.rotation).toEqual(plan.rotation);
  });
  it('keeps the last session', () => {
    expect(removeSession(removeSession(plan, 0), 0).sessions).toHaveLength(1);
  });
});

describe('duplicateNameIssues', () => {
  it('flags a name another session has, whatever the case or spaces', () => {
    const clash: Plan = { ...plan, sessions: [plan.sessions[0]!, { ...plan.sessions[1]!, name: ' PUSH ' }] };
    expect(duplicateNameIssues(clash, 0)).toEqual([{ code: 'session-name-duplicate', params: { name: 'Push' } }]);
    expect(duplicateNameIssues(clash, 1)).toHaveLength(1);
    expect(duplicateNameIssues(plan, 0)).toEqual([]);
  });
  it('does not flag empty names: the editor says they are missing', () => {
    const blank: Plan = {
      ...plan,
      sessions: [
        { ...plan.sessions[0]!, name: '' },
        { ...plan.sessions[1]!, name: '' },
      ],
    };
    expect(duplicateNameIssues(blank, 0)).toEqual([]);
  });
});
