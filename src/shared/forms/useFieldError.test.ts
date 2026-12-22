import { describe, expect, it } from 'vitest';
import { fieldErrorProps } from './useFieldError';

describe('fieldErrorProps', () => {
  it('shows nothing without an error', () => {
    expect(fieldErrorProps(undefined)).toEqual({ validationState: 'none' });
  });

  it('turns the key an error carries into its text', () => {
    expect(fieldErrorProps({ type: 'custom', message: 'form.required' })).toEqual({
      validationState: 'error',
      validationMessage: 'Required',
    });
  });

  it('passes params on to the text', () => {
    expect(
      fieldErrorProps({ type: 'custom', message: 'form.height.tooLow' }, { min: 90, max: 250, unit: 'cm' })
        .validationMessage,
    ).toBe('Height is too low. Enter 90 to 250 cm');
  });

  it('still shows an error that has no key', () => {
    expect(fieldErrorProps({ type: 'required' }).validationMessage).toBe('Check this field');
  });
});
