import { describe, expect, it } from 'vitest';
import { SAMPLE_CTX, sampleFiles } from '../../commands/test-helpers.ts';
import { AGENT_TOOLS, createToolRegistry } from './registry.ts';
import { deleteSplitTool, renameSplitTool, SPLIT_TOOLS } from './splits.ts';
import { sampleWrites } from './test-tools.ts';

const SAVED = 'athletes/sam/splits/old.md';
const OLD_SPLIT = '# Program: Old upper lower\n\n## Meta\n- rotation: Upper → Lower\n\n## Sessions\n';

describe('split tools', () => {
  const registry = createToolRegistry(AGENT_TOOLS);

  it('are all registered, each needing Apply; only deleting a split is destructive', () => {
    const names = [
      'upsert_session',
      'delete_session',
      'move_session',
      'set_rotation',
      'rename_split',
      'create_split',
      'activate_split',
      'duplicate_split',
      'pause_split',
      'delete_split',
    ];
    expect(SPLIT_TOOLS.map(t => t.definition.name)).toEqual(names);
    for (const name of names) {
      const tool = registry.get(name);
      expect(tool?.tier).toBe('confirm');
      expect(tool?.destructive).toBe(name === 'delete_split');
    }
  });

  it('propose even when every value was typed, and write only on Apply', async () => {
    const { fs, writes } = sampleWrites();
    const before = { ...fs.files };
    const outcome = await writes
      .beginTurn('rename my split to Sam 2', SAMPLE_CTX)
      .call(renameSplitTool, { title: 'Sam 2' });
    expect(outcome).toMatchObject({ status: 'proposed', reason: 'confirm_tier' });
    expect(fs.files).toEqual(before);
    if (outcome.status !== 'proposed') throw new Error(outcome.status);
    expect(await writes.apply(outcome.proposal)).toMatchObject({
      status: 'applied',
      files: ['athletes/sam/program.md'],
    });
    expect(fs.files['athletes/sam/program.md']).toMatch(/^# Program: Sam 2\n/);
  });

  it('delete a saved split on Apply, and Undo puts it back', async () => {
    const { fs, writes } = sampleWrites({ ...sampleFiles(), [SAVED]: OLD_SPLIT });
    const outcome = await writes.beginTurn('delete old upper lower', SAMPLE_CTX).call(deleteSplitTool, {
      split: 'old upper lower',
    });
    if (outcome.status !== 'proposed') throw new Error(outcome.status);
    const applied = await writes.apply(outcome.proposal);
    if (applied.status !== 'applied' || applied.action === null) throw new Error(applied.status);
    expect(fs.files[SAVED]).toBeUndefined();
    expect(await writes.undo(applied.action)).toMatchObject({ ok: true });
    expect(fs.files[SAVED]).toBe(OLD_SPLIT);
  });

  it('report a name that isn’t found on Apply, with candidates, and keep the card', async () => {
    const { writes } = sampleWrites();
    const outcome = await writes.beginTurn('delete leg day', SAMPLE_CTX).call(deleteSplitTool, { split: 'Leg day' });
    if (outcome.status !== 'proposed') throw new Error(outcome.status);
    expect(await writes.apply(outcome.proposal)).toEqual({
      status: 'failed',
      code: 'not_found',
      detail: { candidates: [] },
      call: 0,
    });
    expect(writes.proposal(outcome.proposal)).toBeDefined();
  });
});
