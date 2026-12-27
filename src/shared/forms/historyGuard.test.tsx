import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  blockNavigation,
  navigateUnguarded,
  replaceRoute,
  rewriteRoute,
  stepBackTo,
  trackHistory,
  type BlockedMove,
} from './historyGuard';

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
  let n = 0;
  /** Entries of this test's own, so nothing left by an earlier one matters. */
  async function open() {
    n += 1;
    const parent = `#/parent${n}`;
    await link(parent);
    await link(`#/form${n}`);
    return { parent, form: `#/form${n}` };
  }

  it('steps back when the entry before is the parent, so the form leaves history', async () => {
    const { parent, form } = await open();
    expect(stepBackTo(parent)).toBe(true);
    await settle();
    expect(location.hash).toBe(parent);
    history.forward();
    await settle();
    expect(location.hash).toBe(form);
  });

  it('says no when the entry before is another one', async () => {
    const { form } = await open();
    expect(stepBackTo('#/elsewhere')).toBe(false);
    expect(location.hash).toBe(form);
  });

  it('steps back once on a double press', async () => {
    const { parent } = await open();
    await link('#/after');
    history.back();
    await settle();
    expect(stepBackTo(parent)).toBe(true);
    expect(stepBackTo(parent)).toBe(true);
    await settle();
    expect(location.hash).toBe(parent);
    expect(stepBackTo(parent)).toBe(false);
  });

  it('leaves the link to be followed while an overlay holds its own entry (#937)', async () => {
    const { parent } = await open();
    history.pushState({ ...(history.state as object), tallyliftOverlay: 1 }, '');
    expect(stepBackTo(parent)).toBe(false);
    history.back();
    await settle();
    expect(stepBackTo(parent)).toBe(true);
    await settle();
  });

  it('does not take a replaced entry for the one before', async () => {
    const { parent } = await open();
    replaceRoute('#/replaced');
    await settle();
    await link('#/form-after-replace');
    // Before the form is the replaced entry, not the parent the form was opened from.
    expect(stepBackTo(parent)).toBe(false);
    expect(stepBackTo('#/replaced')).toBe(true);
    await settle();
    expect(location.hash).toBe('#/replaced');
  });

  it('steps back to an entry whose address was rewritten in place (#926)', async () => {
    await link('#/calendar');
    rewriteRoute('#/calendar/day');
    await link('#/add');
    expect(stepBackTo('#/calendar/day')).toBe(true);
    await settle();
    expect(location.hash).toBe('#/calendar/day');
  });

  it('keeps the numbering when a link follows a Back, with an entry ahead cut off', async () => {
    const { parent } = await open();
    await link('#/ahead');
    history.back();
    await settle();
    history.back();
    await settle();
    expect(location.hash).toBe(parent);
    // The entry ahead is cut off and the length stays: this is a link, not a replace.
    await link('#/after-back');
    await link('#/form-after-back');
    expect(stepBackTo('#/after-back')).toBe(true);
    await settle();
    expect(location.hash).toBe('#/after-back');
    history.back();
    await settle();
    expect(location.hash).toBe(parent);
  });

  it('asks first while a form is changed, then steps back on leave', async () => {
    const { parent, form } = await open();
    const onBlocked = vi.fn();
    release = blockNavigation(onBlocked);
    expect(stepBackTo(parent)).toBe(true);
    await settle();
    expect(onBlocked).toHaveBeenCalledOnce();
    expect(location.hash).toBe(form);
    (onBlocked.mock.calls[0]![0] as BlockedMove).proceed();
    await settle();
    expect(location.hash).toBe(parent);
  });
});
