// The data folder store keeps the saved format the app always used, so older saves and the e2e seeds still load.
import { beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
const load = () => import('./useDataFolderStore');

describe('data folder store', () => {
  it('starts empty with nothing saved', async () => {
    const { useDataFolderStore } = await load();
    expect(useDataFolderStore.getState()).toMatchObject({ dir: null, demoFiles: null });
  });

  it('loads a folder path saved as a bare string and demo files saved as a bare JSON object', async () => {
    localStorage.setItem('tallylift.dataDir', 'github:me/training@main');
    localStorage.setItem('tallylift.demoFiles', JSON.stringify({ 'a.md': 'hi' }));
    const { useDataFolderStore } = await load();
    expect(useDataFolderStore.getState()).toMatchObject({
      dir: 'github:me/training@main',
      demoFiles: { 'a.md': 'hi' },
    });
  });

  it('saves in the same format, and removes a key when its value is cleared', async () => {
    const { useDataFolderStore } = await load();
    useDataFolderStore.setState({ dir: '/data', demoFiles: { 'b.md': 'yo' } });
    expect(localStorage.getItem('tallylift.dataDir')).toBe('/data');
    expect(localStorage.getItem('tallylift.demoFiles')).toBe('{"b.md":"yo"}');
    useDataFolderStore.setState({ dir: null });
    expect(localStorage.getItem('tallylift.dataDir')).toBeNull();
    expect(localStorage.getItem('tallylift.demoFiles')).toBe('{"b.md":"yo"}');
    useDataFolderStore.setState({ demoFiles: null });
    expect(localStorage.getItem('tallylift.demoFiles')).toBeNull();
  });

  it.each(['not json', '[1,2]', '"text"', 'null'])('reads corrupt demo files (%s) as the sample data', async raw => {
    localStorage.setItem('tallylift.demoFiles', raw);
    const { useDataFolderStore } = await load();
    expect(useDataFolderStore.getState().demoFiles).toBeNull();
  });

  it('writes only the key whose value changed, so a stale tab does not overwrite the other key', async () => {
    localStorage.setItem('tallylift.demoFiles', JSON.stringify({ 'old.md': '1' }));
    const { useDataFolderStore } = await load();
    // Another tab saves new demo files after this tab loaded.
    localStorage.setItem('tallylift.demoFiles', JSON.stringify({ 'new.md': '2' }));
    useDataFolderStore.setState({ dir: '/data' });
    expect(localStorage.getItem('tallylift.dataDir')).toBe('/data');
    expect(localStorage.getItem('tallylift.demoFiles')).toBe('{"new.md":"2"}');
  });

  it('keeps a failed write for takeWriteError, once, and the next write goes through', async () => {
    const { takeWriteError, useDataFolderStore } = await load();
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
      removeItem: () => undefined,
    });
    useDataFolderStore.setState({ dir: '/data' });
    expect(takeWriteError()).toBeInstanceOf(DOMException);
    expect(takeWriteError()).toBeNull();
    vi.unstubAllGlobals();
    useDataFolderStore.setState({ dir: '/data2' });
    expect(localStorage.getItem('tallylift.dataDir')).toBe('/data2');
  });

  it('writes again after a corrupt saved value', async () => {
    localStorage.setItem('tallylift.demoFiles', 'not json');
    const { useDataFolderStore } = await load();
    useDataFolderStore.setState({ demoFiles: { 'a.md': 'x' } });
    expect(localStorage.getItem('tallylift.demoFiles')).toBe('{"a.md":"x"}');
  });
});
