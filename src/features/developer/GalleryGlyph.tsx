/** A plain dumbbell stand-in for a real icon, so the gallery needs no icon package. */
export function GalleryGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path
        d="M3 5v6M6 3v10M10 3v10M13 5v6M6 8h4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
