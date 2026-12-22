import { act, renderHook } from '@testing-library/react';
import * as React from 'react';
import { describe, expect, it } from 'vitest';
import exercises from '../../../../exercises.json';
import type { ExerciseNames } from '../../../../lib/types';
import { freshDraft, withPlan, type Draft } from '../../../shared/onboarding';
import { exerciseNames, useEditStepState } from './useEditStepState';

const library = exercises as ExerciseNames;

function setup(names = ['Push', 'Pull']) {
  const start = withPlan({ ...freshDraft(), from: 'own', customNames: names, step: 'edit' });
  return renderHook(() => {
    const [draft, setDraft] = React.useState<Draft>(start);
    return { draft, edit: useEditStepState(draft, setDraft, library) };
  });
}
const sessionNames = (r: ReturnType<typeof setup>) => r.result.current.draft.plan?.sessions.map(s => s.name);

describe('exerciseNames', () => {
  it('offers the library without the archived ones, by name', () => {
    const list = exerciseNames({
      b: { name: 'B', kit: '', side: '' },
      a: { name: 'A', kit: '', side: '' },
      z: { name: 'Z', kit: '', side: '', archived: true },
    });
    expect(list).toEqual(['a', 'b']);
  });
});

describe('useEditStepState', () => {
  it('names the split', () => {
    const r = setup();
    act(() => r.result.current.edit.setSplitName('Mine'));
    expect(r.result.current.draft.plan?.name).toBe('Mine');
  });

  it('renaming a session renames it in the rotation', () => {
    const r = setup();
    const session = r.result.current.draft.plan!.sessions[0]!;
    act(() => r.result.current.edit.changeSession(0, { ...session, name: 'Upper' }));
    expect(sessionNames(r)).toEqual(['Upper', 'Pull']);
    expect(r.result.current.draft.plan?.rotation).toEqual(['Upper', 'Pull']);
  });

  it('adds a session that comes up last, with a key of its own', () => {
    const r = setup();
    const before = r.result.current.edit.sessionKeys;
    act(() => r.result.current.edit.add());
    expect(sessionNames(r)).toEqual(['Push', 'Pull', 'New session']);
    expect(r.result.current.draft.plan?.rotation.at(-1)).toBe('New session');
    expect(r.result.current.edit.sessionKeys.slice(0, 2)).toEqual(before);
    expect(r.result.current.edit.sessionKeys).toHaveLength(3);
  });

  it('duplicates a session just after it, keeping the keys of the others', () => {
    const r = setup();
    const [a, b] = r.result.current.edit.sessionKeys as [number, number];
    act(() => r.result.current.edit.duplicate(0));
    expect(sessionNames(r)).toEqual(['Push', 'Push copy', 'Pull']);
    const keys = r.result.current.edit.sessionKeys;
    expect(keys[0]).toBe(a);
    expect(keys[2]).toBe(b);
  });

  it('asks before removing, Cancel keeps the session, Remove takes it and its rotation places out', () => {
    const r = setup();
    act(() => r.result.current.edit.askRemove(0));
    expect(r.result.current.edit.removing).toEqual({ index: 0, name: 'Push' });
    act(() => r.result.current.edit.cancelRemove());
    expect(r.result.current.edit.removing).toBeNull();
    expect(sessionNames(r)).toEqual(['Push', 'Pull']);
    act(() => r.result.current.edit.askRemove(0));
    act(() => r.result.current.edit.confirmRemove());
    expect(sessionNames(r)).toEqual(['Pull']);
    expect(r.result.current.draft.plan?.rotation).toEqual(['Pull']);
    expect(r.result.current.edit.canRemove).toBe(false);
    expect(r.result.current.edit.removing).toBeNull();
  });

  it('sets the rotation', () => {
    const r = setup();
    act(() => r.result.current.edit.setRotation(['Pull', 'Push', 'Pull']));
    expect(r.result.current.draft.plan?.rotation).toEqual(['Pull', 'Push', 'Pull']);
  });

  it('reports problems: empty sessions, then a clean plan once exercises are in', () => {
    const r = setup();
    expect(r.result.current.edit.hasProblems).toBe(true);
    const slot = { exercise: 'Barbell Bench Press', sets: 3, reps: [8, 12] as [number, number], kg: 20 };
    for (const i of [0, 1]) {
      const session = r.result.current.draft.plan!.sessions[i]!;
      act(() => r.result.current.edit.changeSession(i, { ...session, slots: [slot] }));
    }
    expect(r.result.current.edit.hasProblems).toBe(false);
  });

  it('hands each session the duplicate-name problem the editor cannot see', () => {
    const r = setup(['Push', 'Push']);
    expect(r.result.current.edit.extraIssues.map(i => i.length)).toEqual([1, 1]);
  });
});
