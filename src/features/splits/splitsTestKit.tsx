import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type * as React from 'react';

export const PROGRAM = `# Program: Two days

Pull then push.

## Meta
- rotation: Pull A → Push A

## Sessions
### Pull A
| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Cable Curl | 2 x 8-10 | 10 | per side |

### Push A
| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Bench Press | 3 x 5 | 8 | |
`;

export const SAVED = `# Program: Old split

## Meta
- status: paused
- rotation: Legs

## Sessions
### Legs
| Exercise | Sets x Reps | Target RPE | Notes |
|---|---|---|---|
| Squat | 3 x 5 | 8 | |
`;

/** The files of a data folder holding PROGRAM as the active split and SAVED as one saved split. */
export const splitsFiles = (): Record<string, string> => ({
  '.coach.json': JSON.stringify({ default_athlete: 'paul' }),
  'athletes/paul/program.md': PROGRAM,
  'athletes/paul/splits/old-split.md': SAVED,
});

export function withClient({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
