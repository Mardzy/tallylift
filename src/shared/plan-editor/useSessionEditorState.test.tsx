import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PlanSession } from '../../../lib/templates';
import { useSessionEditorState } from './useSessionEditorState';

const session: PlanSession = {
  name: 'Push',
  description: '',
  slots: [
    { exercise: 'Bench Press', sets: 3, reps: [5, 8], kg: 60 },
    { exercise: 'Dips', sets: 3, reps: [8, 12], kg: 0 },
  ],
};

function setup(over: Partial<PlanSession> = {}) {
  const onChange = vi.fn();
  const hook = renderHook(() =>
    useSessionEditorState({ session: { ...session, ...over }, onChange, exerciseOptions: ['Fly'] }),
  );
  return { r: hook.result, onChange };
}

describe('useSessionEditorState', () => {
  it('renames the session', () => {
    const { r, onChange } = setup();
    act(() => r.current.setName('Pull'));
    expect(onChange).toHaveBeenCalledWith({ ...session, name: 'Pull' });
  });

  it('adds an exercise at the end, at its own placeholder weight', () => {
    const { r, onChange } = setup();
    act(() => r.current.addSlot('Fly'));
    const slots = onChange.mock.calls[0]![0].slots;
    expect(slots.map((s: { exercise: string }) => s.exercise)).toEqual(['Bench Press', 'Dips', 'Fly']);
    expect(slots[2]).toMatchObject({ sets: 3, reps: [8, 12], kg: 20 });
  });

  it('moves an exercise up and down', () => {
    const { r, onChange } = setup();
    act(() => r.current.moveSlot(1, -1));
    expect(onChange.mock.calls[0]![0].slots.map((s: { exercise: string }) => s.exercise)).toEqual([
      'Dips',
      'Bench Press',
    ]);
    act(() => r.current.moveSlot(0, 1));
    expect(onChange.mock.calls[1]![0].slots.map((s: { exercise: string }) => s.exercise)).toEqual([
      'Dips',
      'Bench Press',
    ]);
  });

  it('removes only after asking, and cancelling removes nothing', () => {
    const { r, onChange } = setup();
    act(() => r.current.askRemove(0));
    expect(r.current.removing).toBe(0);
    expect(r.current.removingExercise).toBe('Bench Press');
    act(() => r.current.cancelRemove());
    expect(onChange).not.toHaveBeenCalled();
    act(() => r.current.askRemove(0));
    act(() => r.current.confirmRemove());
    expect(onChange.mock.calls[0]![0].slots.map((s: { exercise: string }) => s.exercise)).toEqual(['Dips']);
    expect(r.current.removing).toBeNull();
  });

  it('sets sets', () => {
    const { r, onChange } = setup();
    act(() => r.current.setSets(1, 5));
    expect(onChange.mock.calls[0]![0].slots[1].sets).toBe(5);
  });

  it('saves good reps and tells off bad ones without saving them', () => {
    const { r, onChange } = setup();
    act(() => r.current.setReps(0, '6-10'));
    expect(onChange.mock.calls[0]![0].slots[0].reps).toEqual([6, 10]);
    expect(r.current.repsInvalid(0)).toBe(false);
    act(() => r.current.setReps(0, 'lots'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(r.current.repsInvalid(0)).toBe(true);
    expect(r.current.repsFor(0)).toBe('lots');
    expect(r.current.repsFor(1)).toBe('8-12');
  });

  it('turns validation codes into the issues to show, name ones apart', () => {
    const { r } = setup({ name: ' ', slots: [] });
    expect(r.current.nameIssues.map(i => i.code)).toEqual(['session-name-missing']);
    expect(r.current.otherIssues.map(i => i.code)).toEqual(['session-empty']);
  });

  it('adds the issues the caller found, once', () => {
    const onChange = vi.fn();
    const dup = { code: 'session-name-duplicate', params: { name: 'Push' } } as const;
    const { result } = renderHook(() =>
      useSessionEditorState({ session, onChange, exerciseOptions: [], issues: [dup, dup] }),
    );
    expect(result.current.nameIssues).toEqual([dup]);
  });
});
