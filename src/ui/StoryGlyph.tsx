/** A stand-in icon for stories (a dumbbell, minus or plus), so Storybook needs no icon package. */
export function StoryGlyph({ kind = 'dumbbell' }: { kind?: 'dumbbell' | 'minus' | 'plus' }) {
  const paths = { dumbbell: 'M3 5v6M6 3v10M10 3v10M13 5v6M6 8h4', minus: 'M3 8h10', plus: 'M3 8h10M8 3v10' };
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path d={paths[kind]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
