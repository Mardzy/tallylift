import { describe, expect, it } from 'vitest';
import type { ChatItem } from './items';
import { BOTTOM_SLACK, isAtBottom, showWorkingLine } from './transcriptModel';

const user: ChatItem = { key: 'a', kind: 'user', text: 'hi' };
const answer: ChatItem = { key: 'b', kind: 'answer', text: 'Hello' };
const action: ChatItem = {
  key: 'c',
  kind: 'action',
  tool: 'log_set',
  input: {},
  action: 'x',
  units: 'metric',
  today: '2026-12-12',
  files: [],
  undone: false,
};

describe('showWorkingLine', () => {
  it('shows while working before any text has arrived', () => {
    expect(showWorkingLine([], 'working')).toBe(true);
    expect(showWorkingLine([user], 'working')).toBe(true);
  });
  it('shows while working after a tool ran', () => {
    expect(showWorkingLine([user, action], 'working')).toBe(true);
  });
  it('hides while an answer is streaming', () => {
    expect(showWorkingLine([user, answer], 'working')).toBe(false);
  });
  it('shows while a tool runs, even after answer text has streamed', () => {
    expect(showWorkingLine([user, answer], 'working', 'create_split')).toBe(true);
    expect(showWorkingLine([user, answer], 'working', null)).toBe(false);
  });
  it('is gone when done, stopped or paused', () => {
    expect(showWorkingLine([user], 'idle')).toBe(false);
    expect(showWorkingLine([user], 'paused')).toBe(false);
  });
});

describe('isAtBottom', () => {
  it('is true at the bottom and within the slack', () => {
    expect(isAtBottom({ scrollTop: 500, clientHeight: 500, scrollHeight: 1000 })).toBe(true);
    expect(isAtBottom({ scrollTop: 500 - BOTTOM_SLACK, clientHeight: 500, scrollHeight: 1000 })).toBe(true);
  });
  it('is false once scrolled up', () => {
    expect(isAtBottom({ scrollTop: 100, clientHeight: 500, scrollHeight: 1000 })).toBe(false);
  });
  it('is true when everything fits', () => {
    expect(isAtBottom({ scrollTop: 0, clientHeight: 500, scrollHeight: 300 })).toBe(true);
  });
});
