import type { DataFs } from '../../lib/store/fs-store';

/**
 * The same file system, telling `onWrite` the path after every file written or removed, so what reads that file can
 * refetch. A write that fails notifies nobody.
 */
export function watchWrites(fs: DataFs, onWrite: (path: string) => void): DataFs {
  return {
    readText: p => fs.readText(p),
    list: dir => fs.list(dir),
    listDirs: dir => fs.listDirs(dir),
    exists: p => fs.exists(p),
    mkdirp: dir => fs.mkdirp(dir),
    writeText: async (p, text) => {
      await fs.writeText(p, text);
      onWrite(p);
    },
    remove: async p => {
      await fs.remove(p);
      onWrite(p);
    },
  };
}
