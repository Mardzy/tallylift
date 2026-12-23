import { describe, expect, it } from 'vitest';
import { dedent, readableText, reflow } from './readableText';

describe('dedent', () => {
  it('removes the indent the lines after the title share, and keeps deeper indents', () => {
    expect(dedent('MIT License\n\n    Copyright (c) A\n\n    Permission\n      nested  ')).toBe(
      'MIT License\n\nCopyright (c) A\n\nPermission\n  nested',
    );
  });

  it('leaves a one-line text alone', () => {
    expect(dedent('Unlicense')).toBe('Unlicense');
  });
});

describe('reflow', () => {
  it('joins hard-wrapped lines within a paragraph and keeps paragraphs and indented lists', () => {
    expect(reflow('one\ntwo\n\nthree\n\n(a) x\n  (b) y')).toBe('one two\n\nthree\n\n(a) x\n  (b) y');
  });
});

describe('readableText', () => {
  it('changes only whitespace', () => {
    const raw = 'MIT License\n\n    Copyright (c) A\n    Copyright (c) B\n\n    Permission is hereby\n    granted';
    expect(readableText(raw).split(/\s+/)).toEqual(raw.split(/\s+/));
  });
});
