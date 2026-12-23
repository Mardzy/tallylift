import { z } from 'zod';
import type { GitHubConfig } from '../../data/github-sync';

/** What the person types into the connect form. */
export interface GitHubSetupValues {
  repo: string;
  branch: string;
  token: string;
}

/** Reads "owner/name" or a github.com URL; null when it is neither. Handed in by the state hook. */
export type ParseRepo = (text: string) => { owner: string; repo: string } | null;

export const emptyGitHubSetup: GitHubSetupValues = { repo: '', branch: 'main', token: '' };

/** The connect form's rules. Errors are message keys; `formMessage` turns them into text. */
export function githubSetupSchema(parseRepo: ParseRepo) {
  return z.object({
    repo: z.string().refine(text => parseRepo(text) !== null, { error: 'form.repo.invalid' }),
    branch: z.string(),
    token: z.string().refine(text => text.trim() !== '', { error: 'form.token.required' }),
  });
}

/** The repository, branch (trimmed, `main` when empty) and token (trimmed) to connect with. Values must be valid. */
export function githubConfigFrom(values: GitHubSetupValues, parseRepo: ParseRepo): GitHubConfig {
  const parsed = parseRepo(values.repo);
  if (!parsed) throw new Error('Invalid repository');
  return { ...parsed, branch: values.branch.trim() || 'main', token: values.token.trim() };
}
