import { describe, expect, it } from 'vitest';
import { SAMPLE_CTX, sampleFiles } from '../../commands/test-helpers.ts';
import { FIXTURES, readTree } from '../../../test/store-helpers.ts';
import {
  PROFILE_TOOLS,
  addBodyweightTool,
  addMeasurementTool,
  deleteEntryTool,
  editEntryTool,
  editProfileTool,
} from './profile.ts';
import { AGENT_TOOLS, createToolRegistry } from './registry.ts';
import { sampleWrites } from './test-tools.ts';

const PROFILE = 'athletes/sam/profile.md';
const seed = () => ({ ...sampleFiles(), [PROFILE]: readTree(FIXTURES)['athletes/alex/profile.md']! });

describe('profile tools', () => {
  it.each([
    ['add_bodyweight', 'apply'],
    ['add_measurement', 'apply'],
    ['edit_profile', 'apply'],
    ['edit_entry', 'apply'],
    ['delete_entry', 'confirm'],
  ])('registers %s with tier %s', (name, tier) => {
    const tool = createToolRegistry(AGENT_TOOLS).get(name);
    expect(tool?.tier).toBe(tier);
    expect(PROFILE_TOOLS).toContain(tool);
    // Deleting an entry shows the delete card (#177); nothing else here does.
    expect(tool?.destructive).toBe(name === 'delete_entry');
  });

  it('applies a typed bodyweight at once, and Undo takes it back', async () => {
    const { fs, writes } = sampleWrites(seed());
    const outcome = await writes
      .beginTurn('Weighed 82.4 today', SAMPLE_CTX)
      .call(addBodyweightTool, { date: '2026-12-11', value: 82.4 });
    expect(outcome).toMatchObject({ status: 'applied', action: expect.any(String), files: [PROFILE] });
    expect(fs.files[PROFILE]).toContain('| 2026-12-11 | 82.4 |');
    if (outcome.status !== 'applied' || !outcome.action) throw new Error('not applied');
    await writes.undo(outcome.action);
    expect(fs.files).toEqual(seed());
  });

  it('applies typed measurements and a typed correction', async () => {
    const { fs, writes } = sampleWrites(seed());
    const turn = writes.beginTurn('waist 86, chest 103 and that 85.2 was really 85.0', SAMPLE_CTX);
    const values = [
      { name: 'waist', value: 86 },
      { name: 'chest', value: 103 },
    ];
    expect(await turn.call(addMeasurementTool, { date: '2026-12-11', values })).toMatchObject({ status: 'applied' });
    expect(await turn.call(editEntryTool, { kind: 'bodyweight', date: '2026-12-10', value: 85 })).toMatchObject({
      status: 'applied',
    });
    expect(fs.files[PROFILE]).toContain('| 2026-12-10 | 85 |');
  });

  it('proposes a height the person did not type (5 foot 11 is 71 inches)', async () => {
    const { fs, writes } = sampleWrites(seed());
    const outcome = await writes
      .beginTurn("I'm 5 foot 11", { ...SAMPLE_CTX, units: 'imperial' })
      .call(editProfileTool, { height: 71 });
    expect(outcome).toMatchObject({ status: 'proposed', reason: 'untyped_numbers', untyped: [71] });
    expect(fs.files).toEqual(seed());
  });

  it('asks before deleting an entry, and deletes on Apply', async () => {
    const { fs, writes } = sampleWrites(seed());
    const outcome = await writes
      .beginTurn('delete the 10 Dec weigh-in', SAMPLE_CTX)
      .call(deleteEntryTool, { kind: 'bodyweight', date: '2026-12-10' });
    expect(outcome).toMatchObject({ status: 'proposed', reason: 'confirm_tier' });
    expect(fs.files).toEqual(seed());
    if (outcome.status !== 'proposed') throw new Error('not proposed');
    expect(await writes.apply(outcome.proposal)).toMatchObject({ status: 'applied', files: [PROFILE] });
    expect(fs.files[PROFILE]).not.toContain('2026-12-10');
  });

  it('passes a command failure through as a code', async () => {
    const { writes } = sampleWrites(seed());
    const outcome = await writes
      .beginTurn('85 on the 11th', SAMPLE_CTX)
      .call(editEntryTool, { kind: 'bodyweight', date: '2026-12-11', value: 85 });
    expect(outcome).toMatchObject({ status: 'failed', code: 'not_found' });
  });
});
