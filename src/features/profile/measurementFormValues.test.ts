import { describe, expect, it } from 'vitest';
import { formatDateInput, todayIso } from '../../../lib/dates';
import { measurementFrom, noMeasurements, valuesFromMeasurement } from './measurementFormValues';

describe('measurementFormValues', () => {
  it('starts a new entry on today with every field blank', () => {
    const values = valuesFromMeasurement(undefined, 'metric');
    expect(values.date).toBe(formatDateInput(todayIso()));
    expect(noMeasurements(values)).toBe(true);
  });

  it('starts an edit on the entry, in the unit of Units, with the fields not measured blank', () => {
    const entry = { date: '2026-12-01', waist: 84.5, neck: 38 };
    expect(valuesFromMeasurement(entry, 'metric')).toMatchObject({
      date: '2026-12-01',
      waist: '84.5',
      neck: '38',
      calf: '',
    });
    expect(valuesFromMeasurement({ date: '2026-12-01', waist: 81.28 }, 'imperial').waist).toBe('32');
  });

  it('writes the ISO date and only the filled fields, in cm', () => {
    const values = { ...valuesFromMeasurement(undefined, 'metric'), date: '01/12/2026', waist: '84,5', neck: ' 38 ' };
    expect(noMeasurements(values)).toBe(false);
    expect(measurementFrom(values, 'metric')).toEqual({ date: '2026-12-01', waist: 84.5, neck: 38 });
    expect(measurementFrom({ ...values, neck: '', waist: '32' }, 'imperial')).toEqual({
      date: '2026-12-01',
      waist: 81.28,
    });
  });
});
