// DataFs in memory: the browser demo (`npm run dev` outside Tauri) and tests.
import type { DataFs } from './fs-store.ts';

export function memoryFs(files: Record<string, string> = {}): DataFs & { files: Record<string, string> } {
  const store = { ...files };
  const prefix = (dir: string) => (dir.replace(/\/+$/, '') ? dir.replace(/\/+$/, '') + '/' : '');
  return {
    files: store,
    readText: async p => {
      const t = store[p];
      if (t === undefined) throw new Error(`no such file: ${p}`);
      return t;
    },
    writeText: async (p, text) => void (store[p] = text),
    list: async dir =>
      Object.keys(store)
        .filter(k => k.startsWith(prefix(dir)) && !k.slice(prefix(dir).length).includes('/'))
        .map(k => k.slice(prefix(dir).length)),
    listDirs: async dir => [
      ...new Set(
        Object.keys(store)
          .filter(k => k.startsWith(prefix(dir)) && k.slice(prefix(dir).length).includes('/'))
          .map(k => k.slice(prefix(dir).length).split('/')[0] ?? ''),
      ),
    ],
    exists: async p => p in store || Object.keys(store).some(k => k.startsWith(prefix(p))),
    mkdirp: async () => undefined,
    remove: async p => void delete store[p],
  };
}
