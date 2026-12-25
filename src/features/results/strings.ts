export const strings = {
  title: 'Results',
  back: 'Back',
  loading: 'Loading results',
  error: (message: string) => `Couldn't read your data: ${message}`,
  reviewsHeader: 'Weekly reviews',
  reviewSecondary: 'Weekly review',
  review: ({ week, year }: { week: number; year: string }) => `Week ${week}, ${year}`,
  reviewDryRun: ' (dry run)',
  daySecondary: ({ date, sets }: { date: string; sets: number }) => `${date} · ${sets} ${sets === 1 ? 'set' : 'sets'}`,
  notDone: ({ date }: { date: string }) => `${date} · Not done`,
  planned: ({ date }: { date: string }) => `${date} · Planned`,
  logItNow: 'Log it now',
  showEarlier: 'Show earlier months',
  showEarlierReviews: 'Show earlier reviews',
  monthsShown: ({ shown, all }: { shown: number; all: number }) => `Showing ${shown} of ${all} months`,
  reviewsShown: ({ shown, all }: { shown: number; all: number }) => `Showing ${shown} of ${all} reviews`,
  logItNowFor: ({ session, date }: { session: string; date: string }) => `Log it now: ${session}, ${date}`,
  month: ({ month, year }: { month: string; year: string }) => `${month} ${year}`,
  emptyTitle: 'Nothing logged yet',
  emptyText: 'Your finished workouts show up here, newest first.',
  emptyAction: 'Go to Train',
  badDayTitle: 'No such day',
  badDayText: 'This link is not a real date.',
  pickDay: 'Pick a day to see its sets.',
  reviewLoading: 'Loading the review',
  reviewMissing: ({ id }: { id: string }) => `There is no review "${id}".`,
  reviewFailed: ({ id, message }: { id: string; message: string }) => `Review "${id}" could not be opened: ${message}`,
  dryRun: 'Dry run: nothing applied',
  sessionsChip: ({ count }: { count: number }) => `${count} ${count === 1 ? 'session' : 'sessions'}`,
  exercisesChip: ({ count }: { count: number }) => `${count} ${count === 1 ? 'exercise' : 'exercises'}`,
  coachSaw: 'What the coach saw',
  perWeek: 'Sessions per week',
  weekSessions: ({ week, sessions }: { week: string; sessions: number }) =>
    `${week}: ${sessions} ${sessions === 1 ? 'session' : 'sessions'}`,
  lifts: 'Lifts',
  liftsFootnote:
    'Set 1, the first and the latest time in the period. The trend compares their estimated 1RM; under 2% either way is flat.',
  liftSecondary: ({
    tag,
    times,
    first,
    latest,
  }: {
    tag: string;
    times: number;
    first: string | null;
    latest: string;
  }) =>
    [tag, first === null ? `1 session · ${latest}` : `${times} sessions · First ${first} · Latest ${latest}`]
      .filter(Boolean)
      .join(' · '),
  setOn: ({ set, date }: { set: string; date: string }) => `${set}, ${date}`,
  trend: { up: 'Up', flat: 'Flat', down: 'Down' },
  proposals: 'Proposed changes',
  noProposals: 'No changes proposed: the programme stays as it is.',
  point: 'Point',
  structural: 'Structural',
  report: 'Full stats report',
};
