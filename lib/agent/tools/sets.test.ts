import { describe, expect, it } from 'vitest';
import { SAMPLE_CTX } from '../../commands/test-helpers.ts';
import { AGENT_TOOLS, createToolRegistry } from './registry.ts';
import { deleteSetTool, editSetTool, logSetsTool, SET_TOOLS, startSessionTool, swapSessionTool } from './sets.ts';
import { sampleWrites } from './test-tools.ts';

describe('set and day tools', () => {
  it('are registered with their tiers', () => {
    const registry = createToolRegistry(AGENT_TOOLS);
    const tiers = Object.fromEntries(SET_TOOLS.map(t => [t.definition.name, registry.get(t.definition.name)?.tier]));
    expect(tiers).toEqual({
      log_sets: 'apply',
      edit_set: 'apply',
      delete_set: 'confirm',
      start_session: 'apply',
      swap_session: 'confirm',
    });
  });

  it('mark only deleting a set as destructive, so it gets the delete card', () => {
    const flags = Object.fromEntries(SET_TOOLS.map(t => [t.definition.name, t.destructive]));
    expect(flags).toEqual({
      log_sets: false,
      edit_set: false,
      delete_set: true,
      start_session: false,
      swap_session: false,
    });
  });

  it('log sets the person typed straight away, and propose ones they did not', async () => {
    const { writes, fs } = sampleWrites();
    const turn = writes.beginTurn('curls 20 for 10, 15 for 9', SAMPLE_CTX);
    const sets = [
      { load: 20, reps: 10 },
      { load: 15, reps: 9 },
    ];
    expect(await turn.call(logSetsTool, { exercise: 'curl', sets })).toMatchObject({ status: 'applied' });
    expect(fs.files['athletes/sam/log/2026-12-12.md']).toContain('- Cable Curl: 20x10, 15x9\n');
    const guessed = await turn.call(logSetsTool, { exercise: 'curl', sets: [{ load: 17.5, reps: 9 }] });
    expect(guessed).toMatchObject({ status: 'proposed', reason: 'untyped_numbers', untyped: [17.5] });
  });

  it('apply an edit when its new numbers were typed, whatever the set number', async () => {
    const { writes } = sampleWrites();
    const turn = writes.beginTurn('the second curl set on the 8th was 12', SAMPLE_CTX);
    const edit = { date: '2026-12-08', exercise: 'Cable Curl', set: 2, expected: { load: 15, reps: 10 } };
    expect(await turn.call(editSetTool, { ...edit, reps: 12 })).toMatchObject({ status: 'applied' });
    expect(await turn.call(editSetTool, { ...edit, load: 17.5 })).toMatchObject({
      status: 'proposed',
      untyped: [17.5],
    });
  });

  it('ask before deleting a set or doing a different session, and start the due one at once', async () => {
    const { writes } = sampleWrites();
    const turn = writes.beginTurn('delete that and do push', SAMPLE_CTX);
    const del = await turn.call(deleteSetTool, { date: '2026-12-08', exercise: 'Cable Curl', set: 1 });
    expect(del).toMatchObject({ status: 'proposed', reason: 'confirm_tier' });
    const swap = await turn.call(swapSessionTool, { date: '2026-12-11', session: 'Push A' });
    expect(swap).toMatchObject({ status: 'proposed', reason: 'confirm_tier' });
    const start = await turn.call(startSessionTool, {});
    expect(start).toMatchObject({ status: 'failed', code: 'already_exists' });
  });
});
