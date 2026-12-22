import { describe, expect, it } from 'vitest';
import {
  DEFAULT_OUT,
  parseArgs,
  resolveStaticPath,
  selectStories,
  shotName,
  storiesIn,
  type IndexEntry,
} from '../scripts/run-story.ts';

const story = (id: string, type = 'story'): IndexEntry => ({ id, type, title: 't', name: 'n' });
const STORIES = [
  story('ui-button--primary'),
  story('ui-button--ghost'),
  story('ui-buttonbar--one'),
  story('features-train-menu--open'),
];

describe('parseArgs', () => {
  it('takes a target and defaults the folder', () => {
    expect(parseArgs(['ui-button--primary'], 'usage')).toEqual({ target: 'ui-button--primary', out: DEFAULT_OUT });
  });
  it('takes --out before or after the target', () => {
    expect(parseArgs(['--out', 'x', 'a'], 'u')).toEqual({ target: 'a', out: 'x' });
    expect(parseArgs(['a', '--out', 'x'], 'u')).toEqual({ target: 'a', out: 'x' });
  });
  it('throws the usage text for a missing target, a missing folder or an unknown flag', () => {
    expect(() => parseArgs([], 'USAGE')).toThrow('USAGE');
    expect(() => parseArgs(['a', '--out'], 'USAGE')).toThrow('USAGE');
    expect(() => parseArgs(['a', '--bogus'], 'USAGE')).toThrow('USAGE');
    expect(() => parseArgs(['a', 'b'], 'USAGE')).toThrow('USAGE');
  });
});

describe('selectStories', () => {
  it('prefers an exact id', () => {
    expect(selectStories(STORIES, 'ui-button--ghost').map(s => s.id)).toEqual(['ui-button--ghost']);
  });
  it('takes an area as an id prefix, not a name prefix', () => {
    expect(selectStories(STORIES, 'ui-button').map(s => s.id)).toEqual(['ui-button--primary', 'ui-button--ghost']);
    expect(selectStories(STORIES, 'ui').map(s => s.id)).toHaveLength(3);
  });
  it('is empty when nothing matches', () => {
    expect(selectStories(STORIES, 'nope')).toEqual([]);
  });
});

describe('storiesIn', () => {
  it('drops docs entries and tolerates a missing list', () => {
    const entries = { a: story('a'), b: story('b', 'docs') };
    expect(storiesIn({ entries }).map(s => s.id)).toEqual(['a']);
    expect(storiesIn({})).toEqual([]);
  });
});

describe('shotName', () => {
  it('makes a safe png name', () => {
    expect(shotName('ui-button--primary')).toBe('ui-button--primary.png');
    expect(shotName('a/b c')).toBe('a_b_c.png');
  });
});

describe('resolveStaticPath', () => {
  it('maps URLs inside the root and refuses escapes', () => {
    expect(resolveStaticPath('root', '/iframe.html?id=x')).toBe('root/iframe.html');
    expect(resolveStaticPath('root', '/')).toBe('root/index.html');
    expect(resolveStaticPath('root', '/../secret')).toBe('root/secret');
    expect(resolveStaticPath('root', '/%2e%2e/%2e%2e/etc/passwd')).toBe('root/etc/passwd');
  });
});
