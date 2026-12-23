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
});
