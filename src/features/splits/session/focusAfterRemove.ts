/** Attribute that marks each Remove button, and the "Add your first exercise" link, so focus can find them. */
export const REMOVE_ATTR = 'data-slot-remove';
export const ADD_ATTR = 'data-slot-add';

const removeButtons = (root: Document) => root.querySelectorAll<HTMLElement>(`[${REMOVE_ATTR}]`);

function focusAt(root: Document, n: number): void {
  const buttons = removeButtons(root);
  const target = buttons[Math.min(n, buttons.length - 1)] ?? root.querySelector<HTMLElement>(`[${ADD_ATTR}]`);
  target?.focus();
}

/**
 * Once the screen shows one exercise fewer than `before`, focus the Remove button of the exercise that took the removed
 * place `n` (or the one before it when it was last), or the Add link when none is left, so keyboard and screen-reader
 * users keep their place. Gives up after a second.
 */
export function focusAfterRemove(root: Document, n: number, before: number): void {
  if (removeButtons(root).length < before) return focusAt(root, n);
  const watch = new MutationObserver(() => {
    if (removeButtons(root).length >= before) return;
    watch.disconnect();
    focusAt(root, n);
  });
  watch.observe(root.body, { childList: true, subtree: true });
  setTimeout(() => watch.disconnect(), 1000);
}
