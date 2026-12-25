import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { blockNavigation, navigateUnguarded, stepBackTo, trackHistory, type BlockedMove } from './historyGuard';

const settle = () => new Promise(done => setTimeout(done, 80));

/** A link: a new entry with no state (jsdom sends the event itself and keeps the old state on `location.hash = ...`). */
async function link(hash: string) {
  history.pushState(null, '', hash);
  await settle();
}

let release: (() => void) | undefined;
afterEach(() => release?.());
beforeEach(async () => {
  trackHistory();
  await link('#/today');
  await link('#/edit');
});

describe('historyGuard', () => {
  it('hands over a link it undid, and makes it on proceed', async () => {
    const moves: BlockedMove[] = [];
    release = blockNavigation(move => moves.push(move));
    await link('#/history');
    expect(moves).toHaveLength(1);
    expect(location.hash).toBe('#/edit');
    moves[0]!.proceed();
    await settle();
    expect(location.hash).toBe('#/history');
  });

  it('undoes Back and goes back on proceed', async () => {
    const onBlocked = vi.fn();
    release = blockNavigation(onBlocked);
    history.back();
    await settle();
    expect(onBlocked).toHaveBeenCalledOnce();
    expect(location.hash).toBe('#/edit');
    (onBlocked.mock.calls[0]![0] as BlockedMove).proceed();
    await settle();
    expect(location.hash).toBe('#/today');
  });

  it('stops the undone event for other listeners', async () => {
    const seen = vi.fn();
    release = blockNavigation(() => undefined);
    window.addEventListener('hashchange', seen);
    await link('#/history');
    window.removeEventListener('hashchange', seen);
    expect(seen).not.toHaveBeenCalled();
  });

  it('lets moves through once the block is lifted', async () => {
    const onBlocked = vi.fn();
    blockNavigation(onBlocked)();
    await link('#/history');
    expect(onBlocked).not.toHaveBeenCalled();
    expect(location.hash).toBe('#/history');
  });

  it('goes without asking with navigateUnguarded, then guards again', async () => {
    const onBlocked = vi.fn();
    release = blockNavigation(onBlocked);
    navigateUnguarded('#/profile');
    await settle();
    expect(location.hash).toBe('#/profile');
    expect(onBlocked).not.toHaveBeenCalled();
    await link('#/history');
    expect(onBlocked).toHaveBeenCalledOnce();
  });
});

describe('stepBackTo', () => {
  it('steps back when the entry before is the parent, so the form leaves history', async () => {
    expect(stepBackTo('#/today')).toBe(true);
    await settle();
    expect(location.hash).toBe('#/today');
    history.back();
    await settle();
    expect(location.hash).not.toBe('#/edit');
  });

  it('says no when the entry before is another one', async () => {
    expect(stepBackTo('#/more')).toBe(false);
    expect(location.hash).toBe('#/edit');
  });
});
