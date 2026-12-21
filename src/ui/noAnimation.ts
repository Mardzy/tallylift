// Test helper: happy-dom rejects when Fluent cancels an animation on unmount, so tests of dialogs and drawers
// switch animation off, as Fluent does itself where Element.animate is missing.

export function stubNoAnimation() {
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true, writable: true });
}
