import { describe, expect, it } from 'vitest';
import { composerRows, isSendKey, measuredRows } from './composerRows';

describe('composerRows', () => {
  it.each([
    ['', 1],
    ['one line', 1],
    ['a\nb', 2],
    ['a\nb\nc', 3],
    ['1\n2\n3\n4\n5', 5],
    ['1\n2\n3\n4\n5\n6\n7', 5],
  ])('%j is %i rows', (draft, rows) => expect(composerRows(draft)).toBe(rows));
});

describe('isSendKey', () => {
  it('sends on Enter', () => expect(isSendKey({ key: 'Enter', shiftKey: false })).toBe(true));
  it('adds a line on Shift+Enter', () => expect(isSendKey({ key: 'Enter', shiftKey: true })).toBe(false));
  it('ignores other keys', () => expect(isSendKey({ key: 'a', shiftKey: false })).toBe(false));
  it('does not send while an IME is composing', () => {
    expect(isSendKey({ key: 'Enter', shiftKey: false, isComposing: true })).toBe(false);
  });
});

describe('measuredRows', () => {
  it('counts wrapped lines from the content height', () => {
    expect(measuredRows({ contentHeight: 20, lineHeight: 20, draft: 'one long wrapped line' })).toBe(1);
    expect(measuredRows({ contentHeight: 80, lineHeight: 20, draft: 'one long wrapped line' })).toBe(4);
  });
  it('stops at five rows', () => {
    expect(measuredRows({ contentHeight: 400, lineHeight: 20, draft: 'x' })).toBe(5);
  });
  it('is at least one row', () => {
    expect(measuredRows({ contentHeight: 5, lineHeight: 20, draft: '' })).toBe(1);
  });
  it('falls back to the typed lines when nothing is measurable', () => {
    expect(measuredRows({ contentHeight: 0, lineHeight: Number.NaN, draft: 'a\nb' })).toBe(2);
  });
});
