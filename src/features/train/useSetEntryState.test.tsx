import { act, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionRow } from '../../../lib/types';
import { TrainProvider } from './TrainContext';
import type { TrainScreenState } from './useTrainScreenState';
import { useSetEntryState } from './useSetEntryState';

const showToast = vi.hoisted(() => vi.fn());
vi.mock('../../toast', () => ({ showToast }));

const row: SessionRow = {
  id: 'bench',
  name: 'Bench',
  kit: '',
  side: '',
  previous: [],
  previousDate: '',
  goals: [{ load: '62.5', reps: '8+' }],
  did: null,
};

function setup(train: Record<string, unknown> = {}) {
  const save = vi.fn().mockResolvedValue(true);
  const remove = vi.fn().mockResolvedValue(true);
  const undo = vi.fn();
  const setFocusSet = vi.fn();
  const state = {
    units: 'metric',
    train: {
      row,
      rows: [row],
      isRowDone: () => false,
      setIndex: 0,
      editing: null,
      busy: false,
      hold: false,
      save,
      remove,
      undo,
      cancelEdit: vi.fn(),
      focusSet: null,
      setFocusSet,
      ...train,
    },
  } as unknown as TrainScreenState;
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <TrainProvider value={state}>{children}</TrainProvider>
  );
  return { ...renderHook(() => useSetEntryState(), { wrapper }), save, remove, undo, setFocusSet };
}

beforeEach(() => showToast.mockClear());

describe('useSetEntryState', () => {
  it('prefills from the target', () => {
    const { result } = setup();
    expect(result.current.load).toBe('62.5');
    expect(result.current.reps).toBe('8');
    expect(result.current.valid).toBe(true);
    expect(result.current.n).toBe(1);
  });

  it('is invalid for a bad weight or empty reps, and accepts bodyweight', () => {
    const { result } = setup();
    act(() => result.current.setLoad('heavy'));
    expect(result.current.valid).toBe(false);
    act(() => result.current.setLoad('bw - 5'));
    expect(result.current.valid).toBe(true);
    act(() => result.current.setReps(''));
    expect(result.current.valid).toBe(false);
  });

  it('saves the untouched weight as it was and toasts with Undo', async () => {
    const { result, save, undo } = setup();
    await act(async () => void (await result.current.onSubmit()));
    expect(save).toHaveBeenCalledWith('62.5', '8');
    expect(showToast).toHaveBeenCalledWith('Saved set 1: 62.5 × 8', { label: 'Undo', run: expect.any(Function) });
    (showToast.mock.calls[0]![1] as { run: () => void }).run();
    expect(undo).toHaveBeenCalled();
  });

  it('saves a normalised typed weight', async () => {
    const { result, save } = setup();
    act(() => result.current.setLoad('bw - 5'));
    await act(async () => void (await result.current.onSubmit()));
    expect(save).toHaveBeenCalledWith('BW-5', '8');
  });

  it('asks before logging a weight above 1000 kg and saves it as typed once confirmed (#755)', async () => {
    const { result, save } = setup();
    act(() => result.current.setLoad('99999'));
    await act(async () => void result.current.onSubmit());
    expect(result.current.unusual.asking).toBe(true);
    expect(save).not.toHaveBeenCalled();
    act(() => result.current.unusual.cancel());
    expect([result.current.load, result.current.reps]).toEqual(['99999', '8']);
    expect(save).not.toHaveBeenCalled();
    await act(async () => void result.current.onSubmit());
    await act(async () => result.current.unusual.confirm());
    expect(save).toHaveBeenCalledWith('99999', '8');
  });

  it('asks before logging more than 100 reps, also from the keyboard (#755)', async () => {
    const { result, save } = setup();
    act(() => result.current.setReps('1000'));
    await act(async () => result.current.onEnter());
    expect(result.current.unusual.asking).toBe(true);
    await act(async () => result.current.unusual.confirm());
    expect(save).toHaveBeenCalledWith('62.5', '1000');
  });

  it('says nothing when the save is refused', async () => {
    const { result, save } = setup();
    save.mockResolvedValue(false);
    await act(async () => void (await result.current.onSubmit()));
    expect(showToast).not.toHaveBeenCalled();
  });

  it('toasts an update without Undo, and a delete', async () => {
    const { result, remove } = setup({ editing: 0 });
    await act(async () => void (await result.current.onSubmit()));
    expect(showToast).toHaveBeenLastCalledWith('Updated set 1: 62.5 × 8', undefined);
    await act(async () => void (await result.current.onDelete()));
    expect(remove).toHaveBeenCalled();
    expect(showToast).toHaveBeenLastCalledWith('Deleted set 1');
  });

  it('asks for focus on the next set after a logged set, but not after an edit (#768)', async () => {
    const logged = setup();
    await act(async () => void (await logged.result.current.onSubmit()));
    expect(logged.setFocusSet).toHaveBeenCalledWith('bench-1');
    const edited = setup({ editing: 0 });
    await act(async () => void (await edited.result.current.onSubmit()));
    expect(edited.setFocusSet).not.toHaveBeenCalled();
  });

  const focusedBy = (train: Record<string, unknown>, active?: HTMLElement) => {
    const { result, setFocusSet } = setup(train);
    const button = document.createElement('button');
    document.body.append(button);
    active?.focus();
    act(() => result.current.focusIfAsked(button));
    const focused = document.activeElement === button;
    button.remove();
    return { focused, setFocusSet, result };
  };

  it('focuses its Log button only when its own set was asked for, and never while editing', () => {
    expect(focusedBy({ focusSet: 'bench-0' }).focused).toBe(true);
    expect(focusedBy({ focusSet: 'squat-0' }).focused).toBe(false);
    expect(focusedBy({ focusSet: 'bench-3' }).focused).toBe(false);
    expect(focusedBy({ focusSet: 'bench-0', editing: 0 }).focused).toBe(false);
    expect(focusedBy({}).focused).toBe(false);
  });

  it('consumes the request on mount even when it is not its own, so it cannot go stale', () => {
    expect(setup({ focusSet: 'squat-0' }).setFocusSet).toHaveBeenCalledWith(null);
    expect(setup({ focusSet: 'bench-9' }).setFocusSet).toHaveBeenCalledWith(null);
    expect(setup().setFocusSet).not.toHaveBeenCalled();
  });

  it('gives up for an unprefilled next set and when something else already has focus', () => {
    const empty = document.createElement('input');
    document.body.append(empty);
    expect(focusedBy({ focusSet: 'bench-0' }, empty).focused).toBe(false);
    empty.remove();
    const blank = setup({ focusSet: 'bench-0', row: { ...row, goals: [] } });
    act(() => blank.result.current.setReps(''));
    const button = document.createElement('button');
    document.body.append(button);
    act(() => blank.result.current.focusIfAsked(button));
    expect(document.activeElement).not.toBe(button);
    button.remove();
  });

  it('withdraws the request when the save is refused', async () => {
    const { result, save, setFocusSet } = setup();
    save.mockResolvedValue(false);
    await act(async () => void (await result.current.onSubmit()));
    expect(setFocusSet).toHaveBeenLastCalledWith(null);
  });

  it('Enter saves once, however fast it is pressed twice, and not when the entry is invalid', async () => {
    const { result, save } = setup();
    await act(async () => {
      result.current.onEnter();
      result.current.onEnter();
    });
    expect(save).toHaveBeenCalledTimes(1);
    const bad = setup();
    act(() => bad.result.current.setReps(''));
    await act(async () => bad.result.current.onEnter());
    expect(bad.save).not.toHaveBeenCalled();
  });
});
