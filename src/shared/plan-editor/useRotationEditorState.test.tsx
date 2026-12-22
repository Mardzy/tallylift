import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useRotationEditorState } from './useRotationEditorState';

function setup(rotation: string[] = ['Push', 'Pull', 'Push']) {
  const onChange = vi.fn();
  const hook = renderHook(() => useRotationEditorState({ rotation, onChange, sessionNames: ['Push', 'Pull', 'Legs'] }));
  return { r: hook.result, onChange };
}

describe('useRotationEditorState', () => {
  it('moves an entry, repeats and all', () => {
    const { r, onChange } = setup();
    act(() => r.current.moveEntry(1, -1));
    expect(onChange).toHaveBeenCalledWith(['Pull', 'Push', 'Push']);
    expect(r.current.focus).toEqual({ id: 1, by: -1 });
  });

  it('adds a session at the end, even one already there', () => {
    const { r, onChange } = setup();
    act(() => r.current.add('Push'));
    expect(onChange).toHaveBeenCalledWith(['Push', 'Pull', 'Push', 'Push']);
  });

  it('removes only after asking, and cancelling removes nothing', () => {
    const { r, onChange } = setup();
    act(() => r.current.askRemove(1));
    expect(r.current.removingName).toBe('Pull');
    act(() => r.current.cancelRemove());
    expect(onChange).not.toHaveBeenCalled();
    act(() => r.current.askRemove(1));
    act(() => r.current.confirmRemove());
    expect(onChange).toHaveBeenCalledWith(['Push', 'Push']);
    expect(r.current.removing).toBeNull();
  });

  it('reports the rotation codes', () => {
    expect(setup([]).r.current.issues.map(i => i.code)).toEqual(['rotation-empty']);
    expect(setup(['Arms']).r.current.issues.map(i => i.code)).toEqual(['rotation-unknown-session']);
    expect(setup().r.current.issues).toEqual([]);
  });
});
