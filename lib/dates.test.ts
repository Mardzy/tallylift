import { describe, expect, test } from 'vitest';
import { formatDateInput, parseDateInput } from './dates';

// #745: one date text format on every screen, so 12/25 and 25/12 never meet.
describe('date input format', () => {
  test('shows and reads yyyy-mm-dd, whatever the locale', () => {
    expect(formatDateInput('2026-12-25')).toBe('2026-12-25');
    expect(parseDateInput(formatDateInput('2026-12-08'))).toBe('2026-12-08');
  });
  test('still reads dd/mm/yyyy, because the year comes last', () => {
    expect(parseDateInput('08/12/2026')).toBe('2026-12-08');
  });
  test('rejects dates that do not exist', () => {
    expect(parseDateInput('2026-02-30')).toBeNull();
    expect(parseDateInput('12/25/2026')).toBeNull();
  });
});
