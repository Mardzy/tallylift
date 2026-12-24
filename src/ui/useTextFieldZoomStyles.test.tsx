import { describe, expect, it } from 'vitest';
import { textFieldZoomCss } from './useTextFieldZoomStyles.styles';

describe('text field zoom rule (#682)', () => {
  it('makes inputs, textareas and selects 16px on a touch screen only', () => {
    expect(textFieldZoomCss).toMatch(/^@media \(pointer: coarse\) \{/);
    for (const tag of ['input', 'textarea', 'select']) expect(textFieldZoomCss).toContain(`${tag}[class]`);
    expect(textFieldZoomCss).toMatch(/font-size: var\(--fontSizeBase400\)/);
  });

  it('is one rule the browser can parse', () => {
    const sheet = new CSSStyleSheet();
    expect(() => sheet.insertRule(textFieldZoomCss)).not.toThrow();
  });
});
