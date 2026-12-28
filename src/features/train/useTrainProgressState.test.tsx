import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { SessionRow } from '../../../lib/types';
import { useTrainProgressState } from './useTrainProgressState';
import { useTrainProgressStore } from '../../shared/storage/useTrainProgressStore';

afterEach(() => {
  cleanup();
  localStorage.clear();
  useTrainProgressStore.setState({ days: {} });
});

const row = (id: string, did: string[] | null = null): SessionRow => ({
  id,
  name: id,
  kit: '',
  side: '',
  previous: [],
  previousDate: '',
  goals: [{ load: '50', reps: '8' }],
  did,
});
const rows = [row('a', ['50 × 8']), row('b'), row('c')];

describe('useTrainProgressState', () => {
  it('ends the edit on Back, without leaving the page', async () => {
    const { result } = renderHook(() => useTrainProgressState('2026-12-01', rows));
    const href = location.href;
    act(() => result.current.startEdit(0));
    await act(async () => {
      history.back();
    });
    await waitFor(() => expect(result.current.editing).toBeNull());
    expect(location.href).toBe(href);
  });

  it('opens the first exercise not finished', () => {
    const { result } = renderHook(() => useTrainProgressState('2026-12-01', rows));
    expect(result.current.row?.id).toBe('b');
    expect(result.current.next?.id).toBe('c');
    expect(result.current.doneCount).toBe(1);
    expect(result.current.setIndex).toBe(0);
  });

  it('opens a chosen exercise and remembers it for the day', () => {
    const first = renderHook(() => useTrainProgressState('2026-12-01', rows));
    act(() => first.result.current.open('c'));
    expect(first.result.current.row?.id).toBe('c');
    expect(first.result.current.revealing).toBe('c'); // opened by the person: its card is revealed
    const again = renderHook(() => useTrainProgressState('2026-12-01', rows));
    expect(again.result.current.row?.id).toBe('c');
    expect(again.result.current.revealing).toBeNull(); // restored, not opened: the page stays put
    const other = renderHook(() => useTrainProgressState('2026-12-02', rows));
    expect(other.result.current.row?.id).toBe('b');
  });

  it('does not reopen a finished exercise saved as open when coming back', () => {
    const first = renderHook(() => useTrainProgressState('2026-12-01', rows));
    act(() => first.result.current.open('a'));
    expect(first.result.current.row?.id).toBe('a'); // tapped this visit: stays open
    const again = renderHook(() => useTrainProgressState('2026-12-01', rows));
    expect(again.result.current.row?.id).toBe('b'); // restored and finished: the next one opens
  });

  it('opens no exercise on return when every exercise is finished', () => {
    const all = [row('a', ['50 × 8']), row('b', ['50 × 8'])];
    const back = renderHook(() => useTrainProgressState('2026-12-01', all));
    expect(back.result.current.openId).toBeNull();
    act(() => back.result.current.open('b'));
    expect(back.result.current.openId).toBe('b'); // tapped: opens
  });

  it('marks done by hand and reopens', () => {
    const { result } = renderHook(() => useTrainProgressState('2026-12-01', rows));
    act(() => result.current.markDone());
    const b = rows[1]!;
    expect(result.current.isManualDone(b)).toBe(true);
    expect(result.current.isRowDone(b)).toBe(true);
    expect(result.current.doneCount).toBe(2);
    act(() => result.current.reopen());
    expect(result.current.isManualDone(b)).toBe(false);
  });

  it('edits a logged set and cancels', () => {
    const { result } = renderHook(() => useTrainProgressState('2026-12-01', rows));
    act(() => result.current.open('a'));
    act(() => result.current.startEdit(0));
    expect(result.current.editing).toBe(0);
    expect(result.current.setIndex).toBe(0);
    act(() => result.current.cancelEdit());
    expect(result.current.editing).toBeNull();
  });

  it('ends an edit when the day changes', () => {
    const { result, rerender } = renderHook(({ d }) => useTrainProgressState(d, rows), {
      initialProps: { d: '2026-12-01' },
    });
    act(() => result.current.startEdit(0));
    rerender({ d: '2026-12-02' });
    expect(result.current.editing).toBeNull();
  });
});
