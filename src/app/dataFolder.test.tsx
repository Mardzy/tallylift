import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sampleFiles } from '../data/sample';
import {
  BROWSER_DIR,
  clearDemoFiles,
  DATA_DIR_KEY,
  DEMO_KEY,
  demoFs,
  fsFor,
  isSampleData,
  readDataDir,
  saveDemoFiles,
  writeDataDir,
} from './dataFolder';
import { useDataFolderStore } from '../shared/storage/useDataFolderStore';

beforeEach(() => {
  localStorage.clear();
  useDataFolderStore.setState({ dir: null, demoFiles: null });
});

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

describe('a write the device refuses', () => {
  it('throws, as a plain write would, for the folder and for the demo files', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
      removeItem: () => undefined,
    });
    expect(() => writeDataDir('/data')).toThrow();
    expect(() => saveDemoFiles({ 'a.md': 'x' })).toThrow();
    vi.unstubAllGlobals();
  });

  it('leaves what the app holds as it was, and the next write goes through', () => {
    writeDataDir('/kept');
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
      removeItem: () => undefined,
    });
    expect(() => writeDataDir('/refused')).toThrow();
    expect(readDataDir()).toBe('/kept');
    vi.unstubAllGlobals();
    writeDataDir('/next');
    expect(localStorage.getItem('tallylift.dataDir')).toBe('/next');
  });
});

describe('isSampleData', () => {
  it('is the browser demo or the app folder, started without a first-run kind', () => {
    expect(isSampleData({ dir: BROWSER_DIR, firstRun: null, appDir: null })).toBe(true);
    expect(isSampleData({ dir: '/app', firstRun: null, appDir: '/app' })).toBe(true);
  });

  it('is not once the wizard or an empty start chose the folder', () => {
    expect(isSampleData({ dir: BROWSER_DIR, firstRun: 'wizard', appDir: null })).toBe(false);
    expect(isSampleData({ dir: '/app', firstRun: 'empty', appDir: '/app' })).toBe(false);
  });

  it('is not a picked folder, a GitHub folder, no folder, or an app folder not yet known', () => {
    expect(isSampleData({ dir: '/mine', firstRun: null, appDir: '/app' })).toBe(false);
    expect(isSampleData({ dir: '/app', firstRun: null, appDir: null })).toBe(false);
    expect(isSampleData({ dir: null, firstRun: null, appDir: '/app' })).toBe(false);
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
