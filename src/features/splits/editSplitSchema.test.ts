import { describe, expect, it } from 'vitest';
import { editSplitSchema } from './editSplitSchema';

const issues = (name: string) => {
  const result = editSplitSchema.safeParse({ name, description: '' });
  return result.success ? [] : result.error.issues.map(i => i.message);
};

describe('editSplitSchema', () => {
  it('needs a name', () => {
    expect(issues('')).toEqual(['form.split.nameRequired']);
    expect(issues('   ')).toEqual(['form.split.nameRequired']);
  });
  it('refuses a bar or a line break in the name', () => {
    expect(issues('a|b')).toEqual(['form.split.nameChars']);
    expect(issues('a\nb')).toEqual(['form.split.nameChars']);
  });
  it('takes any other name, and any description', () => {
    expect(issues("Sam's two-day split")).toEqual([]);
  });
});
