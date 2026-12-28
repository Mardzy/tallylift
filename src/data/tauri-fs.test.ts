import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataFileError, tauriFs } from './tauri-fs';

const fs = vi.hoisted(() => ({
  exists: vi.fn(),
  mkdir: vi.fn(),
  readDir: vi.fn(),
  readTextFile: vi.fn(),
  remove: vi.fn(),
  writeTextFile: vi.fn(),
}));
vi.mock('@tauri-apps/plugin-fs', () => fs);
vi.mock('@tauri-apps/api/path', () => ({
  join: async (...parts: string[]) => parts.join('/'),
  dirname: async (p: string) => p.slice(0, p.lastIndexOf('/')),
}));

beforeEach(() => vi.clearAllMocks());

describe('tauriFs.writeText', () => {
  it('creates the missing parent folder before writing, so a first write into a fresh root works', async () => {
    const order: string[] = [];
    fs.mkdir.mockImplementation(async () => void order.push('mkdir'));
    fs.writeTextFile.mockImplementation(async () => void order.push('write'));
    await tauriFs('/data/github/o/r/main').writeText('athletes/paul/profile.md', 'x');
    expect(fs.mkdir).toHaveBeenCalledWith('/data/github/o/r/main/athletes/paul', { recursive: true });
    expect(fs.writeTextFile).toHaveBeenCalledWith('/data/github/o/r/main/athletes/paul/profile.md', 'x');
    expect(order).toEqual(['mkdir', 'write']);
  });

  it('creates the root itself for a file at the top level', async () => {
    await tauriFs('/data/github/o/r/main').writeText('.coach.json', '{}');
    expect(fs.mkdir).toHaveBeenCalledWith('/data/github/o/r/main', { recursive: true });
  });
});

describe('tauriFs errors', () => {
  it('turns the plain string a plugin call rejects with into an Error that names the file', async () => {
    fs.readTextFile.mockRejectedValue('failed to read file (os error 13)');
    const read = tauriFs('/data').readText('athletes/me/program.md');
    await expect(read).rejects.toBeInstanceOf(DataFileError);
    await expect(read).rejects.toThrow('athletes/me/program.md: failed to read file (os error 13)');
  });
});
