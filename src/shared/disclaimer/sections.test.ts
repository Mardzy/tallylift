import { describe, expect, it } from 'vitest';
import { disclaimerSections } from './sections';
import { strings } from './strings';

describe('disclaimerSections', () => {
  it('lists every section once, starting with the not-medical-advice line', () => {
    expect(disclaimerSections).toHaveLength(Object.keys(strings.sections).length);
    expect(disclaimerSections[0]?.heading).toBe('Not medical or professional advice');
    expect(new Set(disclaimerSections.map(s => s.heading)).size).toBe(disclaimerSections.length);
  });

  it('has text for each section', () => {
    for (const { heading, text } of disclaimerSections) expect(text.length, heading).toBeGreaterThan(20);
  });
});
