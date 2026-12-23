import { describe, expect, it } from 'vitest';
import { createCommandRunner } from '../../../lib/commands';
import { EMPTY_PROFILE, setProfile } from '../../../lib/profile';
import { SAMPLE_CTX, sampleFiles } from '../../../lib/commands/test-helpers';
import { memoryFs } from '../../../lib/store/memory-fs';
import { lookupDetails } from './useProposalCardsState';

const SPLIT = `# Program: Upper lower

## Sessions

### Upper

| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Bench Press | 3 x 6–10 | 9 | |

### Lower

| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Back Squat | 3 x 6–10 | 9 | |
`;
const PROFILE = setProfile(null, {
  ...EMPTY_PROFILE,
  weights: [{ date: '2026-12-10', kg: 82.4 }],
  measurements: [{ date: '2026-12-10', waist: 86 }],
});
const store = () =>
  createCommandRunner(
    memoryFs({ ...sampleFiles(), 'athletes/sam/splits/upper-lower.md': SPLIT, 'athletes/sam/profile.md': PROFILE }),
    {},
  ).store;

describe('lookupDetails', () => {
  it('finds the logged set a delete would remove, by the exercise as typed', async () => {
    const found = await lookupDetails(
      [{ tool: 'delete_set', input: { date: '2026-12-08', exercise: 'cable curl', set: 2 } }],
      store(),
      SAMPLE_CTX,
    );
    expect(found).toEqual([{ kind: 'set', exercise: 'Cable Curl', set: { load: 15, unit: 'kg', reps: 10 } }]);
  });

  it('gives null for a set that is not there, and nothing for writes that delete nothing to look up', async () => {
    const calls = [{ tool: 'delete_set', input: { date: '2026-12-08', exercise: 'Cable Curl', set: 9 } }];
    expect(await lookupDetails(calls, store(), SAMPLE_CTX)).toEqual([null]);
    expect(await lookupDetails([{ tool: 'log_sets', input: {} }], store(), SAMPLE_CTX)).toBeUndefined();
    expect(await lookupDetails([{ tool: 'delete_exercise', input: {} }], store(), SAMPLE_CTX)).toBeUndefined();
  });

  it('reads a saved split by its name, with its sessions', async () => {
    const found = await lookupDetails([{ tool: 'delete_split', input: { split: 'upper lower' } }], store(), SAMPLE_CTX);
    expect(found).toEqual([{ kind: 'split', title: 'Upper lower', sessions: ['Upper', 'Lower'] }]);
    const none = await lookupDetails([{ tool: 'delete_split', input: { split: 'nobody' } }], store(), SAMPLE_CTX);
    expect(none).toEqual([null]);
  });

  it('reads a bodyweight entry and a measurements entry by their day', async () => {
    const calls = [
      { tool: 'delete_entry', input: { kind: 'bodyweight', date: '2026-12-10' } },
      { tool: 'delete_entry', input: { kind: 'measurements', date: '2026-12-10' } },
      { tool: 'delete_entry', input: { kind: 'bodyweight', date: '2026-01-01' } },
    ];
    expect(await lookupDetails(calls, store(), SAMPLE_CTX)).toEqual([
      { kind: 'weight', value: 82.4, unit: 'kg' },
      { kind: 'measurements', unit: 'cm', values: [{ name: 'waist', value: 86 }] },
      null,
    ]);
  });

  it('finds an old entry however many newer ones there are', async () => {
    const weights = Array.from({ length: 80 }, (_, i) => ({
      date: `2026-${String(Math.floor(i / 28) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      kg: 80 + i / 10,
    }));
    const profile = setProfile(null, { ...EMPTY_PROFILE, weights });
    const runner = createCommandRunner(memoryFs({ ...sampleFiles(), 'athletes/sam/profile.md': profile }), {});
    const oldest = weights[0]!;
    const found = await lookupDetails(
      [{ tool: 'delete_entry', input: { kind: 'bodyweight', date: oldest.date } }],
      runner.store,
      SAMPLE_CTX,
    );
    expect(found).toEqual([{ kind: 'weight', value: 80, unit: 'kg' }]);
  });

  it('reads the session and the rotation a structure change would touch, from the active split', async () => {
    const found = await lookupDetails(
      [
        { tool: 'upsert_session', input: { session: 'pull a', name: 'Pull A' } },
        { tool: 'upsert_session', input: { name: 'Legs' } },
        { tool: 'set_rotation', input: { sessions: ['push a', 'Pull A'] } },
      ],
      store(),
      SAMPLE_CTX,
    );
    expect(found?.[0]).toMatchObject({ kind: 'session', before: { name: 'Pull A', inRotation: true } });
    expect(found?.[1]).toEqual({ kind: 'session', resolved: {}, ambiguous: [], nameTaken: false, before: null });
    expect(found?.[2]).toMatchObject({ kind: 'rotation', before: ['Pull A', 'Push A'], after: ['Push A', 'Pull A'] });
  });

  it('resolves the exercises of a session edit the way the command does, and leaves out one it cannot', async () => {
    const input = {
      session: 'Pull A',
      name: 'Pull A',
      exercises: [
        { exercise: 'CABLE curl', sets: 2, reps: { min: 8, max: 10 } },
        { exercise: 'Zercher Curl', sets: 2, reps: { min: 8, max: 10 } },
      ],
    };
    const found = await lookupDetails([{ tool: 'upsert_session', input }], store(), SAMPLE_CTX);
    expect(found?.[0]).toMatchObject({ kind: 'session', resolved: { 'cable curl': 'Cable Curl' } });
    expect(found?.[0]).not.toHaveProperty('resolved.zercher curl');
  });
});
