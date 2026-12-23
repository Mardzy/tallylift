import { sampleFiles } from '../../src/data/sample';

/** The sample's planned day (Sam, Pull A, 2026-12-11): its log file and the planned sets in it. */
const TODAY = 'athletes/sam/log/2026-12-11.md';

/** The sample's today log with `actual` lines added under `## Actual`, one per exercise. */
function todayWith(actual: string[]): string {
  return `${sampleFiles[TODAY]!.trimEnd()}\n\n## Actual\n${actual.map(line => `- ${line}`).join('\n')}\n`;
}

/** The sample data with today's first set logged: Underhand Lat Pulldown set 1 at 62.5 x 8. */
export const oneSetLogged: Record<string, string> = {
  ...sampleFiles,
  [TODAY]: todayWith(['Underhand Lat Pulldown: 62.5x8']),
};

/** The sample data with every planned set of today logged, so both exercises are done. */
export const sessionFinished: Record<string, string> = {
  ...sampleFiles,
  [TODAY]: todayWith(['Underhand Lat Pulldown: 62.5x8, 50x10, 50x7', 'Cable Curl: 20x10, 15x10']),
};

/** The sample data with no logged days and no reviews: Results has nothing to list. */
export const noHistory: Record<string, string> = Object.fromEntries(
  Object.entries(sampleFiles).filter(([path]) => !path.includes('/log/') && !path.includes('/reviews/')),
);
