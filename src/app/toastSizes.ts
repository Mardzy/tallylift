/**
 * The toast action's smallest size, so Undo is as easy to hit as before. It is src/ui/tokens.ts's `tapTarget` (#83):
 * use that once it is on main, and delete this file.
 */
export const toastActionMin = '48px';

/**
 * How far the toast sits below its default top edge (16 px): a title bar is 64 px tall, so the toast starts under it
 * with a gap, and the screen's title stays readable while the Undo toast shows.
 */
export const toastTopOffset = 56;
