import { tokens } from '@fluentui/react-components';
import { describe, expect, it } from 'vitest';
import { textFieldZoomRules } from './useTextFieldZoomStyles.styles';

describe('text field zoom rules (#682)', () => {
  it('make inputs, textareas and selects 16px on a touch screen only', () => {
    const [query, rules] = Object.entries(textFieldZoomRules)[0] ?? [];
    expect(query).toBe('@media (pointer: coarse)');
    const [selector, declaration] = Object.entries(rules ?? {})[0] ?? [];
    expect(selector).toBe('input[class], textarea[class], select[class]');
    expect(declaration).toEqual({ fontSize: tokens.fontSizeBase400 });
    expect(tokens.fontSizeBase400).toContain('fontSizeBase400');
  });
});
