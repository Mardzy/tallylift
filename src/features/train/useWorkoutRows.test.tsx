import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useWorkoutRows } from './useWorkoutRows';

describe('useWorkoutRows', () => {
  it('adds a row with 3 sets of 8-12, ignores the empty choice, and changes, moves and removes rows', () => {
    const { result } = renderHook(() => useWorkoutRows());
    act(() => result.current.onAdd(null, { value: '' }));
    expect(result.current.rows).toEqual([]);
    act(() => result.current.onAdd(null, { value: 'Row' }));
    act(() => result.current.onAdd(null, { value: 'Curl' }));
    expect(result.current.rows[0]).toEqual({ exercise: 'Row', sets: 3, reps: '8-12' });
    act(() => result.current.patchRow(1, { reps: '10' }));
    act(() => result.current.move(1, -1));
    expect(result.current.rows.map(r => [r.exercise, r.reps])).toEqual([
      ['Curl', '10'],
      ['Row', '8-12'],
    ]);
    act(() => result.current.remove(0));
    expect(result.current.rows.map(r => r.exercise)).toEqual(['Row']);
  });
});
