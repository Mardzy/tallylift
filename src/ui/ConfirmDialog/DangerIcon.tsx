/** A warning triangle, part of its button, so it is hidden from assistive technology. */
export function DangerIcon() {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path
        d="M8 2L1.5 13.5h13zM8 6.5v3.2M8 11.7v.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
