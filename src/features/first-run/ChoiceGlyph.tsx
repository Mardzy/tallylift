const paths = {
  build: 'M3 13V3m0 0h7M3 3l10 10M13 8v5',
  empty: 'M4 3h8v10H4z',
  import: 'M8 2v8m0 0L5 7m3 3 3-3M3 13h10',
  github: 'M8 2a6 6 0 0 0-2 11.7V12c-2 .4-2.5-1-2.5-1M8 2a6 6 0 0 1 2 11.7V12m-4 1.7V12',
  sample: 'M3 12l3-4 3 2 4-6',
  restore: 'M8 10V2m0 0L5 5m3-3 3 3M3 13h10',
  folder: 'M2 4h4l1 1h7v8H2z',
} as const;

export type ChoiceGlyphKind = keyof typeof paths;

/** A small line icon for a start choice's tile, hidden from assistive technology: the row names itself. */
export function ChoiceGlyph({ kind }: { kind: ChoiceGlyphKind }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[kind]} />
    </svg>
  );
}
