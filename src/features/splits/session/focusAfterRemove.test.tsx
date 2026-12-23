import { afterEach, describe, expect, it } from 'vitest';
import { focusAfterRemove } from './focusAfterRemove';

const page = (html: string) => {
  document.body.innerHTML = html;
};
const two = '<button data-slot-remove id="r1"></button><button data-slot-remove id="r2"></button>';
afterEach(() => {
  document.body.innerHTML = '';
});

describe('focusAfterRemove', () => {
  it('focuses the Remove button that took the removed place', () => {
    page(two);
    focusAfterRemove(document, 0, 3);
    expect(document.activeElement?.id).toBe('r1');
  });

  it('focuses the one before when the last was removed', () => {
    page(two);
    focusAfterRemove(document, 2, 3);
    expect(document.activeElement?.id).toBe('r2');
  });

  it('focuses the Add link when no exercise is left', () => {
    page('<a href="#x" data-slot-add id="add"></a>');
    focusAfterRemove(document, 0, 1);
    expect(document.activeElement?.id).toBe('add');
  });

  it('waits until the screen shows one exercise fewer', async () => {
    page(two);
    focusAfterRemove(document, 0, 2);
    expect(document.activeElement?.id).not.toBe('r1');
    document.getElementById('r2')?.remove();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(document.activeElement?.id).toBe('r1');
  });
});
