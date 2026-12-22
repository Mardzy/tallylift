import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { exportZip, exportZipName } from '../lib/export-zip.ts';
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

const text = (b: Uint8Array) => new TextDecoder().decode(b);

describe('exportZip', () => {
  test('round trip: every file of the sample folder comes back byte for byte', async () => {
    const files = readTree(SAMPLE);
    const { bytes } = await exportZip(memoryFs(files));
    const back = unzip(bytes);
    expect(Object.keys(back).sort()).toEqual(Object.keys(files).sort());
    for (const [path, md] of Object.entries(files)) expect(back[path]).toEqual(new TextEncoder().encode(md));
  });

  test('reads a real folder on disk, and a standard unzip accepts it', async () => {
    const { bytes } = await exportZip(nodeFs(SAMPLE));
    const dir = mkdtempSync(join(tmpdir(), 'zip-'));
    const file = join(dir, 'x.zip');
    writeFileSync(file, bytes);
    const listing = execFileSync('python3', [
      '-I',
      '-c',
      'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip());print("\\n".join(z.namelist()))',
      file,
    ]).toString();
    expect(listing.split('\n')[0]).toBe('None');
    expect(listing).toContain('athletes/sam/program.md');
    expect(readFileSync(file).length).toBe(bytes.length);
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
