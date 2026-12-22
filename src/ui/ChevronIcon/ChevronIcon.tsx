import { useChevronIconStyles } from './useChevronIconStyles.styles';

export interface ChevronIconProps {
  /** Which way it points: right at the end of a linked `ListRow`, left on a `TitleBar` Back control. */
  direction: 'left' | 'right';
  /** Extra classes, merged last so the caller wins. */
  className?: string;
}

/** A chevron that is part of its control, so it is hidden from assistive technology. Used by linked `ListRow`s and `TitleBar`.
 * It is `aria-hidden`, so it is never the only label of a control: the control carries its own text or `aria-label`. */
export function ChevronIcon({ direction, className }: ChevronIconProps) {
  const root = useChevronIconStyles({ direction, className });
  return (
    <svg className={root} viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path
        d="M6 3l5 5-5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
