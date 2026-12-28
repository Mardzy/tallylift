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

  const paths = (leftovers: { path: string }[]) => leftovers.map(l => l.path);
  const settings = (files: { path: string; text: string }[]) => files.find(f => f.path === '.coach.json')?.text;

  it("on the sample data, names the sample athlete's files, also added ones, but never the settings", async () => {
    const fs = memoryFs({ ...sampleFiles, [sampleLog]: 'changed', [added]: 'tried', 'exercises.md': 'mine' });
    const { files, leftovers } = await replaceSample(fs, backup, true);
    expect(paths(leftovers)).toEqual(expect.arrayContaining([sampleLog, added]));
    expect(paths(leftovers)).not.toContain('.coach.json');
    expect(paths(leftovers)).not.toContain('exercises.md');
    // The backup has no settings of its own, so it gets ones that open its athlete.
    expect(JSON.parse(settings(files)!)).toMatchObject({ default_athlete: 'me', athletes: { me: { name: 'me' } } });
  });

  it.each([
    ['of the sample athlete', 'athletes/sam/log/2026-12-20.md'],
    ['with no athlete', 'exercises.md'],
  ])('leaves the settings alone for a backup %s', async (_, path) => {
    const { files } = await replaceSample(memoryFs(sampleFiles), [{ path, text: 'x' }], true);
    expect(settings(files)).toBeUndefined();
  });

  it('elsewhere, names only the sample files nobody changed', async () => {
    const fs = memoryFs({ ...sampleFiles, [sampleLog]: 'changed', [added]: 'mine' });
    const { leftovers } = await replaceSample(fs, backup, false);
    expect(paths(leftovers)).toContain('exercises.md');
    expect(paths(leftovers)).not.toContain(sampleLog);
    expect(paths(leftovers)).not.toContain(added);
  });
});
