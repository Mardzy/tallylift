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

/**
 * Whether the on-screen keyboard is up: it shrinks the visual viewport and leaves the layout viewport alone. A small
 * difference is the browser's own bars sliding away, not a keyboard.
 */
export function keyboardUp(layoutHeight: number, visualHeight: number, minimum = 150): boolean {
  return layoutHeight - visualHeight >= minimum;
}
