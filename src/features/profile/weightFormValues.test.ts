import { describe, expect, it } from 'vitest';
import { todayIso, formatDateInput } from '../../../lib/dates';
import { valuesFromWeight, weightEntryFrom } from './weightFormValues';

describe('weightFormValues', () => {
  it('starts a new entry on today with the weight blank', () => {
    expect(valuesFromWeight(undefined, 'metric')).toEqual({ date: formatDateInput(todayIso()), weight: '' });
  });

  it('starts an edit on the entry, in the unit of Units', () => {
    const entry = { date: '2026-12-01', kg: 80.5 };
    expect(valuesFromWeight(entry, 'metric')).toEqual({ date: '2026-12-01', weight: '80.5' });
    expect(valuesFromWeight({ date: '2026-12-01', kg: 79.38 }, 'imperial').weight).toBe('175');
  });

  it('writes the ISO date and kg, from a comma or a point and from lb', () => {
    expect(weightEntryFrom({ date: '01/12/2026', weight: '80,5' }, 'metric')).toEqual({ date: '2026-12-01', kg: 80.5 });
    expect(weightEntryFrom({ date: '01/12/2026', weight: '175' }, 'imperial')).toEqual({
      date: '2026-12-01',
      kg: 79.38,
    });
  });

  it('keeps the stored kg when the weight text is the one shown for the entry', () => {
    const old = { date: '2026-12-01', kg: 90.68 };
    expect(valuesFromWeight(old, 'metric').weight).toBe('90.7');
    const lb = valuesFromWeight({ date: '2026-12-01', kg: 90.68 }, 'imperial');
    expect(weightEntryFrom(lb, 'imperial', old)).toEqual(old);
    expect(weightEntryFrom({ ...lb, weight: ' 199,9 ' }, 'imperial', old)).toEqual(old);
    expect(weightEntryFrom({ ...lb, weight: '200' }, 'imperial', old).kg).not.toBe(old.kg);
  });
});
