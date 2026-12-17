import { describe, expect, it } from 'vitest';
import { measure } from '../scripts/code-metrics.ts';

describe('code metrics', () => {
  it('counts inline styles, hardcoded text and components', () => {
    const src = [
      'export function Card() {',
      '  return <div style={{ gap: 8 }} aria-label="Card"><p>Hello there</p>{n}</div>;',
      '}',
      'const Row = () => null;',
      "showToast('Saved');",
    ].join('\n');
    expect(measure('x.tsx', src)).toEqual({ file: 'x.tsx', lines: 5, styles: 1, text: 3, components: 2 });
  });
});
