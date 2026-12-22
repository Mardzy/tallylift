import type { MoreItemId } from './moreItems';

/** One 16 x 16 stroke path per More item, drawn with the current text colour. */
const MORE_GLYPHS: Record<MoreItemId, string> = {
  profile: 'M8 8a3 3 0 100-6 3 3 0 000 6zM2.5 14c.4-2.6 2.6-4 5.5-4s5.1 1.4 5.5 4',
  quickAdd: 'M8 3v10M3 8h10',
  splits: 'M3 4h10M3 8h10M3 12h10',
  exercises: 'M3 6v4M5.5 4v8M10.5 4v8M13 6v4M5.5 8h5',
  settings: 'M3 5h6M12 5h1M3 11h1M7 11h6M10 3v4M5 9v4',
  githubSync: 'M3 7a5 5 0 018.5-2.5L13 6M13 3v3h-3M13 9a5 5 0 01-8.5 2.5L3 10M3 13v-3h3',
  aiCoach: 'M3 4h10v7H8l-3 2.5V11H3zM6 7.5h4',
  about: 'M8 7v5M8 4.5v.5',
  flagExample: 'M4 14V3M4 3h8l-2 3 2 3H4',
};

/** The icon of a More item, for its tile or its sidebar row. Hidden from assistive technology: the row names it. */
export function MoreGlyph({ id }: { id: MoreItemId }) {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path
        d={MORE_GLYPHS[id]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
