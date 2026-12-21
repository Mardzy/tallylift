import { describe, expect, it } from 'vitest';
import { stubNoAnimation } from './noAnimation';

describe('stubNoAnimation', () => {
  it('removes Element.animate so Fluent skips its motion', () => {
    stubNoAnimation();
    expect(document.createElement('div').animate).toBeUndefined();
  });
});
