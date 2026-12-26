import { describe, expect, test } from 'vitest';
import { NEW_PROGRAM, parseProgram, setSession, setSplitInfo } from '../lib/program.ts';

const TRICKY = [
  'desc line',
  '### Fake',
  '| a | b |',
  '#### Section',
  '## Meta',
  '- rotation: A → B',
  '- status: ended',
  '  | indented |',
  '\\#already escaped',
].join('\n');

describe('description text that looks like structure', () => {
  test('a session description keeps every line and adds no session', () => {
    const md = setSession(NEW_PROGRAM, null, { name: 'Legs', description: TRICKY, sections: [], extra: '' });
    const p = parseProgram(md);
    expect(p.sessions.map(s => s.name)).toEqual(['Legs']);
    expect(p.sessions[0]?.description).toBe(TRICKY);
    expect(p.sessions[0]?.sections).toEqual([]);
    expect(p.rotation).toEqual([]);
    expect(p.status).toBe('active');
  });

  test('saving it again changes nothing', () => {
    const once = setSession(NEW_PROGRAM, null, { name: 'Legs', description: TRICKY, sections: [], extra: '' });
    const s = parseProgram(once).sessions[0]!;
    expect(setSession(once, 'Legs', s)).toBe(once);
  });

  test('a split description keeps every line', () => {
    const md = setSplitInfo(NEW_PROGRAM, 'My split', TRICKY);
    const p = parseProgram(md);
    expect(p.description).toBe(TRICKY);
    expect(p.sessions).toEqual([]);
    expect(p.status).toBe('active');
  });

  test('plain descriptions are written as they are', () => {
    const md = setSession(NEW_PROGRAM, null, { name: 'Legs', description: 'Heavy day', sections: [], extra: '' });
    expect(md).toContain('\nHeavy day\n');
  });
});
