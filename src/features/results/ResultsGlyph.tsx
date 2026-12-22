const PATHS = {
  session: 'M3 6v4M5.5 4v8M10.5 4v8M13 6v4M5.5 8h5',
  review: 'M4 2.5h8v11H4zM6 6h4M6 8.5h4M6 11h2',
} as const;

/** The icon on a Results row's tile, drawn with the current text colour. Hidden from assistive technology: the row names it. */
export function ResultsGlyph({ kind }: { kind: keyof typeof PATHS }) {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path
        d={PATHS[kind]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
