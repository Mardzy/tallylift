import { describe, expect, it } from 'vitest';
import { createFsStore } from '../../lib/store/fs-store';
import { memoryFs } from '../../lib/store/memory-fs';
import { COACH } from '../features/first-run/coach';
import { sampleFiles, seed } from './sample';

const sampleLog = 'athletes/sam/log/2026-12-08.md';

describe('seed', () => {
  it('writes the sample files into an empty folder', async () => {
    const fs = memoryFs({});
    await seed(fs);
    expect(fs.files).toEqual(sampleFiles);
  });

  it('opens the sample athlete in a folder that was started empty, keeping what is there', async () => {
    const own = 'athletes/me/log/2026-12-20.md';
    const config = COACH('me').replace('"kg"', '"lb"');
    const fs = memoryFs({ '.coach.json': config, [own]: 'mine' });
    await seed(fs);
    const store = createFsStore(fs, {});
    expect(await store.defaultAthlete()).toBe('sam');
    expect(Object.keys(await store.readLogs('sam'))).toContain('2026-12-08');
    expect(fs.files[own]).toBe('mine');
    expect(JSON.parse(fs.files['.coach.json']!)).toMatchObject({
      units: 'lb',
      athletes: { me: { name: 'Me' }, sam: { name: 'Sam' } },
    });
  });

  it('keeps a changed sample file', async () => {
    const fs = memoryFs({ ...sampleFiles, [sampleLog]: 'changed' });
    await seed(fs);
    expect(fs.files[sampleLog]).toBe('changed');
    expect(fs.files['.coach.json']).toBe(sampleFiles['.coach.json']);
  });

  it('replaces an unreadable .coach.json', async () => {
    const fs = memoryFs({ '.coach.json': 'not json' });
    await seed(fs);
    expect(fs.files['.coach.json']).toBe(sampleFiles['.coach.json']);
  });
});
