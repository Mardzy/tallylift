import { describe, expect, it } from 'vitest';
import { SAMPLE_CTX, sampleFiles } from '../../commands/test-helpers.ts';
import type { ExerciseNames } from '../../types.ts';
import { deleteExerciseTool, EXERCISE_TOOLS, saveExerciseTool } from './exercises.ts';
import { AGENT_TOOLS, createToolRegistry } from './registry.ts';
import { sampleWrites } from './test-tools.ts';

const SIDECAR = 'exercises.app.json';
const MADE: ExerciseNames = {
  'Band Pull Apart': { name: 'Band Pull Apart', kit: '', side: '', aliases: ['pull apart'], custom: true },
};
const seed = () => ({ ...sampleFiles(), [SIDECAR]: JSON.stringify(MADE, null, 2) + '\n' });

describe('exercise tools', () => {
  const registry = createToolRegistry(AGENT_TOOLS);

  it('are all registered, each needing Apply; only deleting an exercise is destructive', () => {
    const names = ['save_exercise', 'archive_exercise', 'delete_exercise'];
    expect(EXERCISE_TOOLS.map(t => t.definition.name)).toEqual(names);
    for (const name of names) {
      const tool = registry.get(name);
      expect(tool?.tier).toBe('confirm');
      expect(tool?.destructive).toBe(name === 'delete_exercise');
    }
  });

  it('propose even when every value was typed, and write only on Apply', async () => {
    const { fs, writes } = sampleWrites(seed());
    const before = { ...fs.files };
    const outcome = await writes.beginTurn('rename pull apart to Band Pull-Apart', SAMPLE_CTX).call(saveExerciseTool, {
      exercise: 'pull apart',
      name: 'Band Pull-Apart',
    });
    expect(outcome).toMatchObject({ status: 'proposed', reason: 'confirm_tier' });
    expect(fs.files).toEqual(before);
    if (outcome.status !== 'proposed') throw new Error(outcome.status);
    expect(await writes.apply(outcome.proposal)).toMatchObject({ status: 'applied' });
    expect(JSON.parse(fs.files[SIDECAR]!)['Band Pull Apart'].name).toBe('Band Pull-Apart');
  });

  it('delete an exercise on Apply, and Undo puts it back', async () => {
    const { fs, writes } = sampleWrites(seed());
    const before = { ...fs.files };
    const outcome = await writes
      .beginTurn('delete band pull apart', SAMPLE_CTX)
      .call(deleteExerciseTool, { exercise: 'band pull apart' });
    if (outcome.status !== 'proposed') throw new Error(outcome.status);
    const applied = await writes.apply(outcome.proposal);
    if (applied.status !== 'applied' || applied.action === null) throw new Error(applied.status);
    expect(JSON.parse(fs.files[SIDECAR]!)).toEqual({});
    expect(await writes.undo(applied.action)).toMatchObject({ ok: true });
    expect(fs.files).toEqual(before);
  });
});
