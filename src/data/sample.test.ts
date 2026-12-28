import { describe, expect, it } from 'vitest';
import { createFsStore } from '../../lib/store/fs-store';
import { memoryFs } from '../../lib/store/memory-fs';
import { COACH } from '../features/first-run/coach';
import { replaceSample, sampleFiles, seed } from './sample';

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

describe('replaceSample', () => {
  const backup = [{ path: 'athletes/me/log/2026-12-20.md', text: 'mine' }];
  const added = 'athletes/sam/log/2026-12-20.md';

  it('on the sample data, names every sample file and what was added to it', async () => {
    const fs = memoryFs({ ...sampleFiles, [sampleLog]: 'changed', [added]: 'tried' });
    const { files, leftovers } = await replaceSample(fs, backup, true);
    expect(leftovers).toEqual(expect.arrayContaining([...Object.keys(sampleFiles), added]));
    // The backup has no settings of its own, so it gets ones that open its athlete.
    expect(JSON.parse(files.find(f => f.path === '.coach.json')!.text)).toMatchObject({ default_athlete: 'me' });
  });

  it('elsewhere, names only the sample files nobody changed', async () => {
    const fs = memoryFs({ ...sampleFiles, [sampleLog]: 'changed', [added]: 'mine' });
    const { leftovers } = await replaceSample(fs, backup, false);
    expect(leftovers).toContain('exercises.md');
    expect(leftovers).not.toContain(sampleLog);
    expect(leftovers).not.toContain(added);
  });
});
