// Export my data (#307): every file of the data folder in one zip, as a second backup next to GitHub sync.
// A "stored" (uncompressed) zip, written by hand so the app needs no new dependency.
import type { DataFs } from './store/fs-store.ts';
import { COPIES } from './store/synced-fs.ts';

/** The app's local-only folder; only its set-aside sync conflict copies go in the zip. */
const APP_DIR = '.tallylift';
/** Names that hold a secret (GitHub token, Anthropic key). They live outside the data folder; this is the second lock. */
const SECRET_NAME = /token|secret|api[-_.]?key|keystore|credential|password/i;

const isSecret = (path: string) => path.split('/').some(part => SECRET_NAME.test(part));
const isWanted = (path: string) =>
  !isSecret(path) &&
  (!(path === APP_DIR || path.startsWith(`${APP_DIR}/`)) || path === COPIES || path.startsWith(`${COPIES}/`));

/** `tallylift-YYYY-MM-DD.zip`, the date in the person's own time zone. */
export function exportZipName(at: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `tallylift-${at.getFullYear()}-${p(at.getMonth() + 1)}-${p(at.getDate())}.zip`;
}

/** Every file under `dir`, as forward-slash paths. A path that cannot be read as text is walked as a folder. */
async function walk(fs: DataFs, dir: string, out: string[]): Promise<void> {
  for (const name of await fs.list(dir)) {
    const path = dir ? `${dir}/${name}` : name;
    if (!isWanted(path) && !(path === APP_DIR)) continue;
    try {
      await fs.readText(path);
      if (isWanted(path)) out.push(path);
    } catch {
      await walk(fs, path, out);
    }
  }
}

/* eslint-disable no-bitwise -- CRC-32 is defined in bit operations; this block is the only place that uses them */
const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
/* eslint-enable no-bitwise */

/** General-purpose flag bit 11: names are UTF-8. */
const UTF8_FLAG = 0x0800;

/** Reads every file of the data folder and returns a zip of them (stored, names in UTF-8, forward slashes). */
export async function exportZip(fs: DataFs, at: Date = new Date()): Promise<{ name: string; bytes: Uint8Array }> {
  const paths: string[] = [];
  await walk(fs, '', paths);
  paths.sort();
  const enc = new TextEncoder();
  const time = at.getHours() * 2048 + at.getMinutes() * 32 + Math.floor(at.getSeconds() / 2);
  const date = Math.max(at.getFullYear() - 1980, 0) * 512 + (at.getMonth() + 1) * 32 + at.getDate();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const header = (size: number) => {
    const v = new DataView(new ArrayBuffer(size));
    return v;
  };
  for (const path of paths) {
    const name = enc.encode(path);
    const data = enc.encode(await fs.readText(path));
    const crc = crc32(data);
    const local = header(30);
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, UTF8_FLAG, true);
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    chunks.push(new Uint8Array(local.buffer), name, data);
    const entry = header(46);
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, UTF8_FLAG, true);
    entry.setUint16(12, time, true);
    entry.setUint16(14, date, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, data.length, true);
    entry.setUint32(24, data.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const centralSize = central.reduce((n, c) => n + c.length, 0);
  const end = header(22);
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, paths.length, true);
  end.setUint16(10, paths.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  const parts = [...chunks, ...central, new Uint8Array(end.buffer)];
  const bytes = new Uint8Array(parts.reduce((n, c) => n + c.length, 0));
  let at2 = 0;
  for (const c of parts) {
    bytes.set(c, at2);
    at2 += c.length;
  }
  return { name: exportZipName(at), bytes };
}
