export interface Box {
  top: number;
  left: number;
  right: number;
  bottom: number;
}

/** Whether two boxes share any area. Boxes that only touch do not overlap. */
export function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** Whether any of the boxes overlaps the button's, which is when the button yields. Boxes with no size are ignored. */
export function anyUnder(button: Box, boxes: readonly Box[]): boolean {
  return boxes.some(box => box.right > box.left && box.bottom > box.top && overlaps(button, box));
}

export interface Viewport {
  /** The tallest the window has been at this width: the height with no keyboard. */
  tallest: number;
  width: number;
}

/**
 * Tracks the keyboard-free height. A keyboard only ever makes the window shorter, so the tallest height seen at this
 * width is the one without it; a new width (turning the phone) starts again.
 */
export function trackTallest(prev: Viewport | null, width: number, height: number): Viewport {
  if (!prev || prev.width !== width) return { tallest: height, width };
  return { tallest: Math.max(prev.tallest, height), width };
}

/**
 * Whether the on-screen keyboard is up. Some browsers shrink only the visual viewport and some (Android with
 * adjustResize) shrink the layout viewport too, so `tallest` is what the window was without it. A small difference is
 * the browser's own bars sliding away, not a keyboard, and a keyboard needs something to type in.
 */
export function keyboardUp(tallest: number, current: number, typing: boolean, minimum = 150): boolean {
  return typing && tallest - current >= minimum;
}

/** Whether this element takes typed text, which is what brings the keyboard up. */
export function isTypingTarget(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el instanceof HTMLTextAreaElement) return true;
  if (!(el instanceof HTMLInputElement)) return false;
  return !['button', 'checkbox', 'radio', 'range', 'file', 'submit', 'reset', 'image', 'color'].includes(el.type);
}

/**
 * Whether a keyboard was already up when the page loaded (a restored tab with a field focused), when there is no
 * earlier, taller height to compare with: on a touch screen, the window is under 60% of the screen and something takes
 * typing. The browser's own bars never take that much.
 */
export function keyboardUpAtMount(screenHeight: number, height: number, typing: boolean, touch: boolean): boolean {
  return touch && typing && screenHeight > 0 && height < screenHeight * 0.6;
}

/** The selector for a modal on the page: a native dialog that is open, or anything marked modal. */
export const MODAL_SELECTOR = 'dialog[open], [aria-modal="true"]';
