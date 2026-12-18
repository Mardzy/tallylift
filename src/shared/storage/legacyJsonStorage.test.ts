import { beforeEach, describe, expect, it, vi } from 'vitest';
import { legacyJsonStorage } from './legacyJsonStorage';

const items = new Map<string, string>();
beforeEach(() => {
  items.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
    removeItem: (k: string) => void items.delete(k),
  });
});

describe('legacyJsonStorage', () => {
  it('reads a bare value as version 0', () => {
    items.set('k', JSON.stringify({ a: 1 }));
    expect(legacyJsonStorage().getItem('k')).toEqual({ state: { a: 1 }, version: 0 });
  });

  it('reads its own wrapped value as is', () => {
    items.set('k', JSON.stringify({ state: { a: 1 }, version: 2 }));
    expect(legacyJsonStorage().getItem('k')).toEqual({ state: { a: 1 }, version: 2 });
  });

  it('falls back to old keys, then runs afterWrite on save', () => {
    const afterWrite = vi.fn();
    const storage = legacyJsonStorage({ readOld: () => ({ old: true }), afterWrite });
    expect(storage.getItem('k')).toEqual({ state: { old: true }, version: 0 });
    void storage.setItem('k', { state: { old: true }, version: 1 });
    expect(JSON.parse(items.get('k') ?? '')).toEqual({ state: { old: true }, version: 1 });
    expect(afterWrite).toHaveBeenCalledOnce();
  });

  it('returns null when nothing is saved', () => {
    expect(legacyJsonStorage().getItem('k')).toBeNull();
  });
});
