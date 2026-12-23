import { describe, expect, it } from 'vitest';
import { sessionSchema } from './sessionSchema';

const issues = (name: string, others: string[] = ['Pull A']) => {
  const result = sessionSchema(others).safeParse({ name, description: '' });
  return result.success ? [] : result.error.issues.map(i => i.message);
};

describe('sessionSchema', () => {
  it('needs a name', () => expect(issues('  ')).toEqual(['form.session.nameRequired']));
  it('allows at most 50 characters', () => {
    expect(issues('x'.repeat(51))).toEqual(['form.session.nameTooLong']);
    expect(issues('x'.repeat(50))).toEqual([]);
  });
  it('refuses a bar, a hash or a line break', () => {
    for (const bad of ['a|b', 'a#b', 'a\nb']) expect(issues(bad)).toEqual(['form.session.nameChars']);
  });
  it('refuses another session name, whatever the case', () => {
    expect(issues('pull a')).toEqual(['form.session.nameTaken']);
    expect(issues('Legs')).toEqual([]);
  });
});
