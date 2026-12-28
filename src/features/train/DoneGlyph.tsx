/** A tick for the tile of a finished exercise. The tile hides it from assistive technology. */
export function DoneGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" focusable="false">
      <path
        d="M3 8.5l3.5 3.5L13 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
