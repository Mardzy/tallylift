import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Stepper, type StepperProps } from './Stepper';

afterEach(cleanup);

const stepper = (props: Partial<StepperProps> = {}) => {
  const onChange = vi.fn();
  render(
    <FluentProvider theme={webLightTheme}>
      <Stepper
        label="Weight"
        value={60}
        onChange={onChange}
        decreaseLabel="Less weight"
        increaseLabel="More weight"
        decreaseIcon={<svg />}
        increaseIcon={<svg />}
        step={2.5}
        {...props}
      />
    </FluentProvider>,
  );
  return onChange;
};

describe('Stepper', () => {
  it('puts the label on the input itself', () => {
    stepper();
    expect(screen.getByRole('spinbutton').getAttribute('aria-label')).toBe('Weight');
  });

  it('shows the typed value in a spin button named by the label', () => {
    stepper();
    expect((screen.getByRole('spinbutton', { name: 'Weight' }) as HTMLInputElement).value).toBe('60');
  });

  it('steps up and down by step', () => {
    const onChange = stepper();
    fireEvent.click(screen.getByRole('button', { name: 'More weight' }));
    expect(onChange).toHaveBeenLastCalledWith(62.5);
    fireEvent.click(screen.getByRole('button', { name: 'Less weight' }));
    expect(onChange).toHaveBeenLastCalledWith(57.5);
  });

  it('turns a button off at its limit', () => {
    stepper({ value: 100, max: 100 });
    expect((screen.getByRole('button', { name: 'More weight' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Less weight' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('takes a typed number on blur', () => {
    const onChange = stepper();
    const input = screen.getByRole('spinbutton', { name: 'Weight' });
    fireEvent.change(input, { target: { value: '72.5' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(72.5);
  });

  it('takes a comma as the decimal mark', () => {
    const onChange = stepper();
    const input = screen.getByRole('spinbutton', { name: 'Weight' });
    fireEvent.change(input, { target: { value: '62,5' } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith(62.5);
  });

  it('does not turn an empty field into 0', () => {
    const onChange = stepper();
    const input = screen.getByRole('spinbutton', { name: 'Weight' });
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(onChange).not.toHaveBeenCalled();
  });
});
