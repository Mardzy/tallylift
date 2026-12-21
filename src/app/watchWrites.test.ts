import { describe, expect, it } from 'vitest';
import { memoryFs } from '../../lib/store/memory-fs';
import { watchWrites } from './watchWrites';

describe('watchWrites', () => {
  it('tells the path after a write and after a remove', async () => {
    const seen: string[] = [];
    const fs = watchWrites(memoryFs(), p => seen.push(p));
    await fs.writeText('a/b.md', 'x');
    await fs.remove('a/b.md');
    expect(seen).toEqual(['a/b.md', 'a/b.md']);
  });

  it('still reads, lists and checks through to the real file system', async () => {
    const seen: string[] = [];
    const fs = watchWrites(memoryFs({ 'a/b.md': 'x' }), p => seen.push(p));
    expect(await fs.readText('a/b.md')).toBe('x');
    expect(await fs.list('a')).toEqual(['b.md']);
    expect(await fs.exists('a/b.md')).toBe(true);
    await fs.mkdirp('c');
    expect(seen).toEqual([]);
  });

  it('writes before it tells, so a refetch sees the new file', async () => {
    let seenText = '';
    const base = memoryFs();
    const fs = watchWrites(base, p => void base.readText(p).then(t => (seenText = t)));
    await fs.writeText('a.md', 'new');
    await Promise.resolve();
    expect(seenText).toBe('new');
  });

  it('tells nobody when the write fails', async () => {
    const seen: string[] = [];
    const broken = { ...memoryFs(), writeText: () => Promise.reject(new Error('disk full')) };
    const fs = watchWrites(broken, p => seen.push(p));
    await expect(fs.writeText('a.md', 'x')).rejects.toThrow('disk full');
    expect(seen).toEqual([]);
  });
});
