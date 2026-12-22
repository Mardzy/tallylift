/** The data folder's `.coach.json` for a new athlete: the file that makes a folder a coach data folder. */
export const COACH = (athlete: string): string =>
  JSON.stringify(
    { schema: 1, units: 'kg', language: 'en', default_athlete: athlete, athletes: { [athlete]: { name: 'Me' } } },
    null,
    2,
  ) + '\n';
