import { describe, expect, it } from 'vitest';
import { MODELS } from '../../../lib/agent/client';
import { MODEL_NAMES } from './modelNames';

describe('MODEL_NAMES', () => {
  it('names every model the AI coach can use', () => {
    expect(Object.keys(MODEL_NAMES).sort()).toEqual([...MODELS].sort());
    for (const id of MODELS) expect(MODEL_NAMES[id]).not.toBe('');
  });
});
