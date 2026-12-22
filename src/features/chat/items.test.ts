import { describe, expect, it } from 'vitest';
import { applyEvent, appendText, markUndone, setProposalState, type ChatItem } from './items';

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
