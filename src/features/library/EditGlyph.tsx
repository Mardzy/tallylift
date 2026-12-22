/** A pencil, part of its button, so hidden from assistive technology. */
export function EditGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path
        d="M10.5 3.5l2 2M3 13l.5-2.5 7-7 2 2-7 7L3 13z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
