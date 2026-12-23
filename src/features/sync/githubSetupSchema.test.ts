import { parseRepo } from '../../../lib/store/github-api';
import { describe, expect, it } from 'vitest';
import { githubConfigFrom, githubSetupSchema } from './githubSetupSchema';

const check = (values: Partial<{ repo: string; branch: string; token: string }>) => {
  const r = githubSetupSchema(parseRepo).safeParse({
    repo: 'me/training',
    branch: 'main',
    token: 'github_pat_x',
    ...values,
  });
  return r.success ? [] : r.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
};

describe('githubSetupSchema', () => {
  it('accepts owner/name and a github.com URL', () => {
    expect(check({})).toEqual([]);
    expect(check({ repo: 'https://github.com/me/training.git' })).toEqual([]);
  });

  it('names what is wrong', () => {
    expect(check({ repo: 'training' })).toEqual(['repo: form.repo.invalid']);
    expect(check({ repo: '' })).toEqual(['repo: form.repo.invalid']);
    expect(check({ token: '   ' })).toEqual(['token: form.token.required']);
  });

  it('accepts an empty branch, which means main', () => {
    expect(check({ branch: '' })).toEqual([]);
  });
});

describe('githubConfigFrom', () => {
  it('trims, and falls back to main', () => {
    expect(githubConfigFrom({ repo: ' me/training ', branch: '  ', token: ' github_pat_x ' }, parseRepo)).toEqual({
      owner: 'me',
      repo: 'training',
      branch: 'main',
      token: 'github_pat_x',
    });
  });
});
