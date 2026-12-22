import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useLastLogged } from './useLastLogged';

const set = { date: 'd1', exercise: 'bench', index: 0, load: '50', reps: '8' };

describe('useLastLogged', () => {
  it('remembers a set for its day and forgets it for another', () => {
    const { result, rerender } = renderHook(({ date }) => useLastLogged(date), { initialProps: { date: 'd1' } });
    expect(result.current.lastLogged).toBeNull();
    act(() => result.current.remember(set));
    expect(result.current.lastLogged).toEqual(set);
    rerender({ date: 'd2' });
    expect(result.current.lastLogged).toBeNull();
    expect(result.current.current()).toBeNull();
  });

  it('an old handle still sees the latest set', () => {
    const { result } = renderHook(() => useLastLogged('d1'));
    const early = result.current.current;
    act(() => result.current.remember(set));
    expect(early()).toEqual(set);
    act(() => result.current.remember(null));
    expect(early()).toBeNull();
  });
});
