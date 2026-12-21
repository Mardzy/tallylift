/** A minus or a plus stand-in for a real icon, so the gallery needs no icon package. */
export function StepGlyph({ kind }: { kind: 'minus' | 'plus' }) {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path
        d={kind === 'plus' ? 'M3 8h10M8 3v10' : 'M3 8h10'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
