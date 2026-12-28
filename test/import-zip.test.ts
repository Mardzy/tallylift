import { describe, expect, test } from 'vitest';
import { exportZip } from '../lib/export-zip.ts';
import { readBackupZip } from '../lib/import-zip.ts';
import { memoryFs } from '../lib/store/memory-fs.ts';
import { SAMPLE, readTree } from './store-helpers.ts';

const LOG = 'athletes/sam/log/2026-12-01.md';

const zipOf = async (files: Record<string, string>) => (await exportZip(memoryFs(files))).bytes;

/** A zip in which one file's name is swapped, in both places, for another of the same length. */
async function renamed(from: string, to: string, others: Record<string, string> = {}): Promise<Uint8Array> {
  const bytes = await zipOf({ ...others, [from]: 'x' });
  const [a, b] = [new TextEncoder().encode(from), new TextEncoder().encode(to)];
  expect(b.length).toBe(a.length);
  for (let i = 0; i + a.length <= bytes.length; i++) if (a.every((c, k) => bytes[i + k] === c)) bytes.set(b, i);
  return bytes;
}

/** A copy with one little-endian number changed, `offset` bytes into the central directory. */
function patched(bytes: Uint8Array, offset: number, value: number): Uint8Array {
  const copy = bytes.slice();
  const v = new DataView(copy.buffer);
  v.setUint16(v.getUint32(copy.length - 6, true) + offset, value, true);
  return copy;
}

const errorOf = (bytes: Uint8Array) => {
  const result = readBackupZip(bytes);
  return result.ok ? null : result.error;
};

describe('readBackupZip', () => {
  test('an exported zip reads back to the same files', async () => {
    const files = {
      ...readTree(SAMPLE),
      '.tallylift/conflicts/2026-12-01T10-00-00Z__exercises.md': 'mine',
      'athletes/анна/program.md': '\uFEFFЖим\r\n',
      'athletes/анна/empty.md': '',
    };
    const result = readBackupZip(await zipOf(files));
    expect(result.ok && Object.fromEntries(result.files.map(f => [f.path, f.text]))).toEqual(files);
  });

  test('refuses what is not a zip, and a zip cut short', async () => {
    const bytes = await zipOf({ [LOG]: 'x' });
    expect(errorOf(new TextEncoder().encode('not a zip at all, just some text'))).toBe('not_a_zip');
    expect(errorOf(new Uint8Array())).toBe('not_a_zip');
    expect(errorOf(bytes.subarray(0, bytes.length - 1))).toBe('not_a_zip');
    expect(errorOf(bytes.subarray(10))).toBe('damaged');
  });

  test('refuses a changed byte, naming the file', async () => {
    const bytes = await zipOf({ [LOG]: 'x' });
    bytes[30 + LOG.length] = 'y'.charCodeAt(0);
    expect(readBackupZip(bytes)).toEqual({ ok: false, error: 'damaged', path: LOG });
  });

  test('refuses an index that disagrees with the files', async () => {
    const bytes = await zipOf({ [LOG]: 'x' });
    expect(errorOf(patched(bytes, 24, 2))).toBe('damaged'); // size
    expect(errorOf(patched(bytes, 42, 9))).toBe('damaged'); // offset of the file
    expect(errorOf(patched(bytes, 28, 500))).toBe('damaged'); // name length
  });

  test('refuses compressed and encrypted entries: Export makes neither', async () => {
    const bytes = await zipOf({ [LOG]: 'x' });
    expect(errorOf(patched(bytes, 10, 8))).toBe('not_a_backup');
    expect(errorOf(patched(bytes, 8, 0x0801))).toBe('not_a_backup');
  });

  test('refuses an unrelated zip, and one with files Export never writes', async () => {
    expect(errorOf(await zipOf({ 'holiday/photo.txt': 'x' }))).toBe('not_a_backup');
    expect(errorOf(await zipOf({}))).toBe('not_a_backup');
    expect(errorOf(await renamed('athletes/sam/notes.md', '.tallylift/state.json'))).toBe('not_a_backup');
    expect(errorOf(await renamed('athletes/sam/abcde', 'athletes/sam/token'))).toBe('not_a_backup');
  });

  test('refuses a name used twice, or as both a file and a folder', async () => {
    const bytes = await zipOf({ 'athletes/a.md': 'x', 'athletes/b.md': 'y' });
    const twice = new TextDecoder().decode(bytes).replaceAll('b.md', 'a.md');
    expect(errorOf(new TextEncoder().encode(twice))).toBe('damaged');
    expect(errorOf(await zipOf({ 'athletes/sam': 'x', 'athletes/sam/log.md': 'y' }))).toBe('damaged');
  });

  test.each(['.TallyLift/state.json', '.tallylift./state.json', '.tallylift /state.json', '.TALLYLIFT/conflicts/a.md'])(
    'refuses %j, the app folder under another spelling',
    async path => {
      // Export itself leaves some of these out, so the name is swapped in afterwards.
      const stand = 'z'.repeat(path.length);
      const bytes = await renamed(stand, path, { 'athletes/sam/program.md': 'ok' });
      expect(readBackupZip(bytes)).toEqual({ ok: false, error: 'not_a_backup', path });
    },
  );

  test('checks very deep names quickly', async () => {
    // Swapped in too: exporting a folder that deep would be the slow part.
    const deep = `athletes/${'a/'.repeat(30_000)}x.md`;
    const bytes = await renamed('z'.repeat(deep.length), deep);
    const start = performance.now();
    expect(errorOf(bytes)).toBeNull();
    expect(performance.now() - start).toBeLessThan(2000);
  });

  test.each([
    '../outside.md',
    'athletes/../../x.md',
    '/etc/passwd',
    'athletes\\..\\x.md',
    'C:/windows/x.md',
    'athletes/.. /x.md',
    'athletes//x.md',
    'athletes/./x.md',
    'athletes/a\u0000b.md',
  ])('refuses the path %j, which would land outside the data folder', async path => {
    const bytes = await renamed('a'.repeat(new TextEncoder().encode(path).length), path);
    expect(readBackupZip(bytes)).toEqual({ ok: false, error: 'unsafe_path', path });
  });
});
