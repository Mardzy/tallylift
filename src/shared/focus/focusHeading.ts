const OVERLAY = '[role="dialog"],[role="menu"],[role="listbox"],[aria-modal="true"]';

const visible = (el: HTMLElement) => el.checkVisibility?.() ?? true;

/** Puts keyboard focus on the screen's h1 so a screen reader announces it (WCAG 2.4.3). False while no h1 is drawn. */
export function focusHeading(root: ParentNode = document): boolean {
  const heading = [...root.querySelectorAll<HTMLElement>('h1')].find(h => visible(h) && !h.closest(OVERLAY));
  if (!heading) return false;
  if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  return true;
}
