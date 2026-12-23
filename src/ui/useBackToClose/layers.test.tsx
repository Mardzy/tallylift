import { afterEach, describe, expect, it } from 'vitest';
import { layers, layersAre } from './layers';

afterEach(() => history.replaceState(null, ''));

describe('layers', () => {
  it('reads the depth from the history state, 0 for the page itself', async () => {
    expect(layers()).toBe(0);
    history.replaceState({ other: 1, tallyliftOverlay: 2 }, '');
    expect(layers()).toBe(2);
    history.replaceState({ tallyliftOverlay: 'two' }, '');
    expect(layers()).toBe(0);
    await layersAre(0);
  });
});
