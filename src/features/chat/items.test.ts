import { describe, expect, it } from 'vitest';
import {
  applyEvent,
  appendText,
  failUnsettled,
  markUndone,
  markUndoError,
  setProposalState,
  withCalls,
  withoutNotices,
  type ChatItem,
} from './items';

describe('appendText', () => {
  it('starts an answer, then grows it', () => {
    const one = appendText([], 'Hel', 'k1');
    expect(appendText(one, 'lo', 'k2')).toEqual([{ key: 'k1', kind: 'answer', text: 'Hello' }]);
  });

  it('starts a new answer after an action', () => {
    const items: ChatItem[] = [{ key: 'a', kind: 'failed', tool: 't', code: 'x' }];
    expect(appendText(items, 'Hi', 'k')).toHaveLength(2);
  });
});

describe('applyEvent', () => {
  it('adds action, proposal and failed items', () => {
    let items: ChatItem[] = [];
    items = applyEvent(items, { type: 'action', tool: 'log_set', input: { a: 1 }, action: 'a1', files: ['f'] }, 'k1');
    items = applyEvent(items, { type: 'proposal', id: 'p1', reason: 'confirm_tier' }, 'k2');
    items = applyEvent(items, { type: 'failed', tool: 'log_set', code: 'not_found' }, 'k3');
    expect(items.map(i => i.kind)).toEqual(['action', 'proposal', 'failed']);
    expect(items[0]).toMatchObject({ action: 'a1', undone: false, files: ['f'] });
    expect(items[1]).toMatchObject({ proposal: 'p1', state: 'waiting' });
  });

  it('turns an applied one-call card into that call’s own action line', () => {
    const waiting = withCalls(applyEvent([], { type: 'proposal', id: 'p1', reason: 'untyped_numbers' }, 'k1'), () => ({
      id: 'p1',
      reason: 'untyped_numbers',
      calls: [{ tool: 'log_sets', input: { sets: [] } }],
    }));
    const value = { exercise: 'Bench Press', first: 1, sets: [{ load: '77', reps: '7' }] };
    const items = applyEvent(
      waiting,
      { type: 'action', tool: 'proposal', input: 'p1', action: 'a2', files: [], value: [value] },
      'k2',
    );
    expect(items[1]).toMatchObject({ kind: 'action', tool: 'log_sets', input: { sets: [] }, value, action: 'a2' });
  });

  it('settles the proposal when its apply reports an action', () => {
    const waiting = applyEvent([], { type: 'proposal', id: 'p1', reason: 'write_cap' }, 'k1');
    const items = applyEvent(waiting, { type: 'action', tool: 'proposal', input: 'p1', action: 'a2', files: [] }, 'k2');
    expect(items[0]).toMatchObject({ kind: 'proposal', state: 'applied' });
    expect(items[1]).toMatchObject({ kind: 'action', tool: 'proposal' });
  });
});

describe('markUndone and setProposalState', () => {
  it('change only the matching item', () => {
    let items = applyEvent([], { type: 'action', tool: 't', input: 1, action: 'a1', files: [] }, 'k1');
    items = applyEvent(items, { type: 'action', tool: 't', input: 2, action: 'a2', files: [] }, 'k2');
    expect(markUndone(items, 'a2').map(i => i.kind === 'action' && i.undone)).toEqual([false, true]);
    const p = applyEvent([], { type: 'proposal', id: 'p1', reason: 'confirm_tier' }, 'k');
    expect(setProposalState(p, 'p9', 'cancelled')).toEqual(p);
    expect(setProposalState(p, 'p1', 'cancelled')[0]).toMatchObject({ state: 'cancelled' });
  });
});

describe('failed events', () => {
  it('keeps the candidates of a write that failed, for the chips', () => {
    const items = applyEvent(
      [],
      { type: 'failed', tool: 'log_sets', code: 'not_found', detail: { candidates: ['Incline Press'] } },
      'k',
    );
    expect(items).toEqual([
      { key: 'k', kind: 'failed', tool: 'log_sets', code: 'not_found', candidates: ['Incline Press'] },
    ]);
  });

  it('marks a read failure and offers no candidates, even if its detail has some', () => {
    const items = applyEvent(
      [],
      { type: 'failed', tool: 'get_split', code: 'not_found', detail: { candidates: ['program.md'] }, read: true },
      'k',
    );
    expect(items).toEqual([{ key: 'k', kind: 'failed', tool: 'get_split', code: 'not_found', read: true }]);
  });

  it('withoutNotices drops errors, the step limit and guard refusals, and keeps everything else', () => {
    const keep: ChatItem[] = [
      { key: '1', kind: 'user', text: 'hi' },
      { key: '2', kind: 'failed', tool: 'log_sets', code: 'invalid_input' },
      { key: '3', kind: 'failed', tool: 'get_split', code: 'not_found', read: true },
    ];
    const notices: ChatItem[] = [
      { key: '4', kind: 'error', code: 'offline' },
      { key: '5', kind: 'stepLimit' },
      { key: '6', kind: 'failed', tool: 'log_sets', code: 'stale' },
    ];
    expect(withoutNotices([...keep, ...notices])).toEqual(keep);
  });
});

describe('undo outcomes on the line', () => {
  const line = (): ChatItem[] =>
    applyEvent([], { type: 'action', tool: 't', input: 1, action: 'a1', files: [], value: { x: 1 } }, 'k1', {
      units: 'imperial',
      today: '2026-12-22',
    });

  it('keeps the units and result an action ran with', () => {
    expect(line()[0]).toMatchObject({ units: 'imperial', today: '2026-12-22', value: { x: 1 } });
  });

  it('flags a stale undo, and a later undo clears it', () => {
    const stale = markUndoError(line(), 'a1', 'stale');
    expect(stale[0]).toMatchObject({ undone: false, undoError: 'stale' });
    const done = markUndone(stale, 'a1');
    expect(done[0]).toMatchObject({ undone: true });
    expect(done[0]).not.toHaveProperty('undoError');
  });

  it('flags already undone', () => {
    expect(markUndone(line(), 'a1', true)[0]).toMatchObject({ undone: true, already: true });
  });

  it('keeps Undone when a second Undo finds the action gone', () => {
    const done = markUndone(line(), 'a1');
    expect(markUndone(done, 'a1', true)[0]).not.toHaveProperty('already');
    expect(markUndoError(done, 'a1', 'failed')[0]).not.toHaveProperty('undoError');
  });
});

describe('failUnsettled', () => {
  const waiting = applyEvent([], { type: 'proposal', id: 'p1', reason: 'write_cap' }, 'k1');

  it('marks the card failed', () => {
    const failed = failUnsettled(waiting, 'p1')[0];
    expect(failed).toMatchObject({ state: 'failed' });
    expect(failed).not.toHaveProperty('partial');
  });

  it('marks it partial when the Apply could not take back all it wrote (#180)', () => {
    const items = applyEvent(waiting, { type: 'failed', tool: 'proposal', code: 'partial_write' }, 'k2');
    expect(failUnsettled(items, 'p1')[0]).toMatchObject({ state: 'failed', partial: true });
  });

  it("does not take another card's earlier partial_write for this Apply's own failure", () => {
    const two = applyEvent(waiting, { type: 'proposal', id: 'p2', reason: 'write_cap' }, 'k2');
    // p1's Apply ended partial; later p2's Apply failed cleanly. `from` is the transcript length when p2's began.
    const afterP1 = applyEvent(two, { type: 'failed', tool: 'proposal', code: 'partial_write' }, 'k3');
    const settled = failUnsettled(afterP1, 'p1');
    const afterP2 = applyEvent(settled, { type: 'failed', tool: 'proposal', code: 'crashed' }, 'k4');
    const result = failUnsettled(afterP2, 'p2', settled.length);
    expect(result.find(i => i.kind === 'proposal' && i.proposal === 'p1')).toMatchObject({ partial: true });
    const second = result.find(i => i.kind === 'proposal' && i.proposal === 'p2');
    expect(second).toMatchObject({ state: 'failed' });
    expect(second).not.toHaveProperty('partial');
  });
});
