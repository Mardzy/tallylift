import { describe, expect, test } from 'vitest';
import { exportZip, exportZipName } from '../lib/export-zip.ts';
import type { DataFs } from '../lib/store/fs-store.ts';
import { memoryFs } from '../lib/store/memory-fs.ts';
import { nodeFs } from '../lib/store/node-fs.ts';
import { SAMPLE, readTree } from './store-helpers.ts';

/** A reader written from the zip spec, so the test does not trust the writer's own layout. */
function unzip(bytes: Uint8Array): Record<string, Uint8Array> {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = v.getUint16(bytes.length - 22 + 10, true);
  let p = v.getUint32(bytes.length - 22 + 16, true);
  const out: Record<string, Uint8Array> = {};
  for (let i = 0; i < count; i++) {
    expect(v.getUint32(p, true)).toBe(0x02014b50);
    expect(v.getUint16(p + 8, true)).toBe(0x0800);
    const size = v.getUint32(p + 24, true);
    const nameLen = v.getUint16(p + 28, true);
    const local = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen));
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    out[name] = bytes.slice(start, start + size);
    p += 46 + nameLen;
  }
  return out;
}

/** What the real app's disk gives: `list` names files only, so folders are found with `listDirs`. */
const filesOnly = (fs: DataFs): DataFs => ({
  ...fs,
  list: async d => (await fs.list(d)).filter(n => !n.includes('/')),
});

const text = (b: Uint8Array) => new TextDecoder().decode(b);

describe('exportZip', () => {
  test('round trip: every file of the sample folder comes back byte for byte', async () => {
    const files = readTree(SAMPLE);
    const { bytes } = await exportZip(memoryFs(files));
    const back = unzip(bytes);
    expect(Object.keys(back).sort()).toEqual(Object.keys(files).sort());
    for (const [path, md] of Object.entries(files)) expect(back[path]).toEqual(new TextEncoder().encode(md));
  });

  test('reads a real folder on disk, byte for byte', async () => {
    const back = unzip((await exportZip(nodeFs(SAMPLE))).bytes);
    const files = readTree(SAMPLE);
    expect(Object.keys(back).sort()).toEqual(Object.keys(files).sort());
    for (const [path, md] of Object.entries(files)) expect(text(back[path]!)).toBe(md);
  });

  test('every entry carries the CRC-32 of its bytes', async () => {
    const { bytes } = await exportZip(memoryFs({ 'a.md': '123456789' }));
    // 0xCBF43926 is the standard CRC-32 check value of "123456789"; the central directory starts after the entry.
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(v.getUint32(14, true)).toBe(0xcbf43926);
  });

  test('finds every file when list names files only, as on the real disk', async () => {
    const files = readTree(SAMPLE);
    const disk = memoryFs(files);
    const real: DataFs = {
      ...disk,
      list: async d => (await disk.list(d)).filter(n => `${d ? `${d}/` : ''}${n}` in files),
    };
    const back = unzip((await exportZip(filesOnly(real))).bytes);
    expect(Object.keys(back).sort()).toEqual(Object.keys(files).sort());
    expect(Object.keys(back).some(p => p.includes('/log/'))).toBe(true);
  });

  test("the app's own folder: only data files, not the web view files that share it on Linux and Android", async () => {
    const data = ['.coach.json', 'exercises.md', 'exercises.app.json', 'gym.md', 'athletes/sam/log/2026-12-26.md'];
    const copy = '.tallylift/conflicts/2026-12-26T10-00-00Z__exercises.md';
    const webView = [
      'localstorage/tauri_localhost_0.localstorage',
      'WebKitCache/Version 17/salt',
      'hsts-storage.sqlite',
      'shared_prefs/keystore.xml',
      'github/me/log/main/athletes/sam/program.md',
    ];
    const fs = memoryFs(Object.fromEntries([...data, copy, ...webView].map(p => [p, 'x'])));
    const { bytes, skipped } = await exportZip(filesOnly(fs), new Date(), { appFolder: true });
    expect(Object.keys(unzip(bytes)).sort()).toEqual([...data, copy].sort());
    expect(skipped).toEqual([]);
  });

  test('reports what it left out instead of dropping it silently', async () => {
    const fs = memoryFs({ 'a.md': 'x', '.tallylift/github-token': 't', 'notes/token-ring.md': 'about tokens' });
    const gone = {
      ...fs,
      readText: async (p: string) => (p === 'a.md' ? Promise.reject(new Error('denied')) : fs.readText(p)),
    };
    const { bytes, skipped } = await exportZip(gone);
    expect(Object.keys(unzip(bytes))).toEqual([]);
    expect(skipped).toEqual(
      expect.arrayContaining([
        { path: '.tallylift/github-token', reason: 'secret' },
        { path: 'notes/token-ring.md', reason: 'secret' },
        { path: 'a.md', reason: 'unreadable' },
      ]),
    );
  });

  test('the name is tallylift-YYYY-MM-DD.zip', async () => {
    expect(exportZipName(new Date(2026, 11, 3, 10))).toBe('tallylift-2026-12-03.zip');
    expect((await exportZip(memoryFs({}), new Date(2026, 0, 9))).name).toBe('tallylift-2026-01-09.zip');
  });

  test('keeps sync-conflict copies and UTF-8 names, with forward slashes', async () => {
    const copy = '.tallylift/conflicts/2026-12-01T10-00-00.000Z__athletes~sam~log~2026-12-01.md';
    const files = { 'athletes/sam/log/2026-12-01.md': 'a', [copy]: 'mine', 'athletes/анна/program.md': 'Жим' };
    const back = unzip((await exportZip(memoryFs(files))).bytes);
    expect(text(back[copy]!)).toBe('mine');
    expect(text(back['athletes/анна/program.md']!)).toBe('Жим');
    expect(Object.keys(back).some(n => n.includes('\\'))).toBe(false);
  });

  test('no secret appears in the zip', async () => {
    const files = {
      'athletes/sam/program.md': 'ok',
      '.tallylift/github-token': 'ghp_SECRET1',
      '.tallylift/settings.json': '{"anthropicKey":"sk-ant-SECRET2"}',
      '.tallylift/sync.json': '{}',
      'keystore/anthropic-api-key': 'sk-ant-SECRET3',
    };
    const { bytes } = await exportZip(memoryFs(files));
    expect(Object.keys(unzip(bytes))).toEqual(['athletes/sam/program.md']);
    expect(text(bytes)).not.toMatch(/SECRET/);
  });
});
