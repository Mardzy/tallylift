import { beforeEach, describe, expect, it } from 'vitest';
import { sampleFiles } from '../data/sample';
import {
  BROWSER_DIR,
  clearDemoFiles,
  DATA_DIR_KEY,
  DEMO_KEY,
  demoFs,
  fsFor,
  readDataDir,
  saveDemoFiles,
  writeDataDir,
} from './dataFolder';

beforeEach(() => localStorage.clear());

describe('the data folder path', () => {
  it('keeps the keys the shell always used', () => {
    expect(DATA_DIR_KEY).toBe('tallylift.dataDir');
    expect(DEMO_KEY).toBe('tallylift.demoFiles');
  });

  it('is remembered, read back and forgotten', () => {
    expect(readDataDir()).toBeNull();
    writeDataDir('/data/tallylift');
    expect(localStorage.getItem('tallylift.dataDir')).toBe('/data/tallylift');
    expect(readDataDir()).toBe('/data/tallylift');
    writeDataDir(null);
    expect(readDataDir()).toBeNull();
  });
});

describe('the browser demo', () => {
  it('starts from the sample data', async () => {
    const fs = demoFs();
    expect(await fs.exists('athletes/sam/program.md')).toBe(true);
    expect(Object.keys(sampleFiles).length).toBeGreaterThan(3);
  });

  it('keeps what is written, across a reload', async () => {
    await demoFs().writeText('notes.md', 'hello');
    expect(JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}')).toMatchObject({ 'notes.md': 'hello' });
    expect(await demoFs().readText('notes.md')).toBe('hello');
  });

  it('keeps a removal too', async () => {
    const fs = demoFs();
    await fs.remove('athletes/sam/program.md');
    expect(await demoFs().exists('athletes/sam/program.md')).toBe(false);
  });

  it('opens saved files instead of the sample, until they are cleared', async () => {
    saveDemoFiles({ 'only.md': 'x' });
    expect(await demoFs().exists('only.md')).toBe(true);
    expect(await demoFs().exists('athletes/sam/program.md')).toBe(false);
    clearDemoFiles();
    expect(await demoFs().exists('athletes/sam/program.md')).toBe(true);
  });

  it('is what the browser folder name opens', async () => {
    const fs = fsFor(BROWSER_DIR, () => undefined);
    expect(await fs?.exists('athletes/sam/program.md')).toBe(true);
  });

  it('opens nothing for a GitHub folder whose token is gone', () => {
    expect(fsFor('github:me/data@main', () => undefined)).toBeNull();
  });
});
