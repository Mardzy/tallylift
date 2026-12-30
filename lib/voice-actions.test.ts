import { describe, expect, test } from 'vitest';
import { createFsStore } from './store/fs-store.ts';
import { memoryFs } from './store/memory-fs.ts';
import { carryOut, type VoiceMemory } from './voice-actions.ts';

const LOG = 'athletes/sam/log/2026-12-11.md';
const setup = () => {
  const fs = memoryFs({
    '.coach.json': '{"default_athlete":"sam"}',
    [LOG]: '---\ndate: 2026-12-11\nsession: Push\nstatus: planned\n---\n\n## Plan\n- Dip: BW x 8\n',
  });
  const memory: VoiceMemory = { pending: null, written: null };
  const clock = { today: '2026-12-11', hour: 18 };
  return { fs, context: { store: createFsStore(fs, {}), units: 'metric' as const, clock, memory } };
};

describe('carryOut', () => {
  test('logs a bodyweight set as Train would', async () => {
    const { fs, context } = setup();
    const { result, memory } = await carryOut(context, { kind: 'set', reps: 8 });
    expect(result).toMatchObject({ code: 'logged', load: 'BW', reps: 8, day: { state: 'done' } });
    expect(fs.files[LOG]).toContain('- Dip: BWx8');
    expect(memory.written).toMatchObject({ exercise: 'Dip', index: 0 });
  });

  test('has nothing to undo or confirm on its own', async () => {
    const { context } = setup();
    expect((await carryOut(context, { kind: 'undo' })).result.code).toBe('nothing-to-undo');
    expect((await carryOut(context, { kind: 'yes' })).result.code).toBe('not-understood');
  });
});
