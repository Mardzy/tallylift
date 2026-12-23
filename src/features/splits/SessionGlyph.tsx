/** A dumbbell for the session's tile. The tile hides it from assistive technology. */
export function SessionGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" focusable="false">
      <path
        d="M2 6v4M4.5 4v8M11.5 4v8M14 6v4M4.5 8h7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
