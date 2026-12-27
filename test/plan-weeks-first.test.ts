import { describe, expect, it } from 'vitest';
import { parseProgram } from '../lib/program';
import { weeksFirst } from '../lib/plans';
import type { Logs } from '../lib/types';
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
    expect(weeksFirst(program, logs, '2026-12-11')).toMatchObject({ session: 'Pull A' });
  });

  it('is the one the rotation has due when nothing is planned', async () => {
    const { program, logs } = await read();
    // Past the sample's plan of the 11th: nothing ahead. Pull A was done last.
    expect(weeksFirst(program, logs, '2026-12-12')).toMatchObject({ session: 'Push A' });
  });

  it('places a session the rotation names twice by the plans before it', async () => {
    const { program } = await read();
    const base = program.sessions[0]!;
    const session = (name: string) => ({ ...base, name });
    const twice = {
      ...program,
      sessions: ['Upper A', 'Lower', 'Upper B'].map(session),
      rotation: ['Upper A', 'Lower', 'Upper B', 'Lower'],
    };
    const day = (name: string) => ({ status: 'planned', session: name, plan: ['x'], actual: [] });
    const logs = { '2026-12-14': day('Upper B'), '2026-12-16': day('Lower') } as unknown as Logs;
    expect(weeksFirst(twice, logs, '2026-12-11')).toEqual({ session: 'Upper A', at: 0 });
  });
});
