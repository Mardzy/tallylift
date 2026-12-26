import { describe, expect, it } from 'vitest';
import { parseProgram } from '../lib/program';
import { weeksFirst } from '../lib/plans';
import { createFsStore } from '../lib/store/fs-store';
import { memoryFs } from '../lib/store/memory-fs';
import { sampleFiles } from '../src/data/sample';
import exercises from '../exercises.json';
import type { ExerciseNames } from '../lib/types';

const read = async (extra: Record<string, string> = {}) => {
  const store = createFsStore(memoryFs({ ...sampleFiles, ...extra }), exercises as ExerciseNames);
  return { program: parseProgram((await store.readProgramMd('sam'))!), logs: await store.readLogs('sam') };
};
const planned = (date: string, session: string) =>
  `---\ndate: ${date}\nsession: ${session}\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 15 x 8\n`;

describe('weeksFirst', () => {
  it('is the session after the last plan from today on', async () => {
    const { program, logs } = await read({ 'athletes/sam/log/2026-12-20.md': planned('2026-12-20', 'Push A') });
    expect(weeksFirst(program, logs, '2026-12-11')).toBe('Pull A');
  });

  it('is the one the rotation has due when nothing is planned', async () => {
    const { program, logs } = await read();
    // Past the sample's plan of the 11th: nothing ahead. Pull A was done last.
    expect(weeksFirst(program, logs, '2026-12-12')).toBe('Push A');
  });
});
