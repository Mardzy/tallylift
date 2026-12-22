const paths = {
  up: 'M4 10l4-4 4 4',
  down: 'M4 6l4 4 4-4',
  plus: 'M3 8h10M8 3v10',
  minus: 'M3 8h10',
  remove: 'M3.5 5h9M6.5 5V3.5h3V5M5 5l.5 8h5L11 5',
} as const;

/** A small line icon for the editor's buttons, hidden from assistive technology: each button names itself. */
export function Glyph({ kind }: { kind: keyof typeof paths }) {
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
