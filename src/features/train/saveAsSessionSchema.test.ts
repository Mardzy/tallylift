import { describe, expect, it } from 'vitest';
import { validateSession } from '../../../lib/program';
import { saveAsSessionSchema } from './saveAsSessionSchema';

const check = (values: { name: string; where?: string }) => {
  const r = saveAsSessionSchema(['Pull A']).safeParse({ where: 'spare', ...values });
  return r.success ? [] : r.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
};

describe('saveAsSessionSchema', () => {
  it('accepts a new name, in the rotation or spare', () => {
    expect(check({ name: 'Arms' })).toEqual([]);
    expect(check({ name: 'Arms', where: 'rotation' })).toEqual([]);
  });

  it('names what is wrong', () => {
    expect(check({ name: ' ' })).toEqual(['name: form.session.nameRequired']);
    expect(check({ name: 'x'.repeat(51) })).toEqual(['name: form.session.nameTooLong']);
    expect(check({ name: 'a|b' })).toEqual(['name: form.session.nameChars']);
    expect(check({ name: 'pull a' })).toEqual(['name: form.session.nameTaken']);
  });

  it('refuses a place that is neither', () => {
    expect(check({ name: 'Arms', where: 'elsewhere' })).toHaveLength(1);
  });
});

describe('saveAsSessionSchema and validateSession (lib/program)', () => {
  it.each([
    ['empty', ''],
    ['blank', '   '],
    ['50 characters', 'x'.repeat(50)],
    ['51 characters', 'x'.repeat(51)],
    ['a pipe', 'a|b'],
    ['a hash', 'a#b'],
    ['a line break', 'a\nb'],
    ['a taken name in other case', 'PULL a'],
    ['a taken name with spaces', '  Pull A '],
    ['a new name', 'Arms'],
  ])('agree on %s', (_, name) => {
    const others = ['Pull A'];
    const schema = saveAsSessionSchema(others).safeParse({ name, where: 'spare' }).success;
    expect(schema).toBe(validateSession(name, others) === null);
  });
});
