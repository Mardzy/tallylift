/**
 * The AI coach glyph the More screens use: a speech bubble. The same path as `aiCoach` in features/more/MoreGlyph.tsx,
 * copied because a feature never imports another feature (Code rule 7): change both together.
 * Hidden from assistive technology: the heading names it.
 */
export function AiCoachIcon() {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path
        d="M3 4h10v7H8l-3 2.5V11H3zM6 7.5h4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
