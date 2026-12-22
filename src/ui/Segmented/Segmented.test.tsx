import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Segmented } from './Segmented';

afterEach(cleanup);

const options = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
] as const;

const wrap = (ui: React.ReactElement) => render(<FluentProvider theme={webLightTheme}>{ui}</FluentProvider>);

describe('Segmented', () => {
  it('is a radiogroup with one checked radio', () => {
    wrap(<Segmented label="Theme" options={options} value="dark" onChange={vi.fn()} />);
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'Dark' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Light' }).getAttribute('aria-checked')).toBe('false');
  });

  it('reports the pressed option', () => {
    const onChange = vi.fn();
    wrap(<Segmented label="Theme" options={options} value="dark" onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: 'System' }));
    expect(onChange).toHaveBeenCalledWith('system');
  });

  it('fills the checked option differently from the others', () => {
    wrap(<Segmented label="Theme" options={options} value="light" onChange={vi.fn()} />);
    expect(screen.getByRole('radio', { name: 'Light' }).className).not.toBe(
      screen.getByRole('radio', { name: 'Dark' }).className,
    );
  });

  it.each([
    ['ArrowRight', 'Dark', 'system'],
    ['ArrowLeft', 'Light', 'system'],
    ['ArrowRight', 'System', 'light'],
    ['ArrowDown', 'Light', 'dark'],
    ['ArrowUp', 'Dark', 'light'],
  ])('selects the neighbour on %s from %s', (key, from, expected) => {
    const onChange = vi.fn();
    wrap(<Segmented label="Theme" options={options} value="dark" onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('radio', { name: from }), { key });
    expect(onChange).toHaveBeenCalledWith(expected);
    expect(document.activeElement).toBe(
      screen.getByRole('radio', { name: expected === 'system' ? 'System' : expected === 'dark' ? 'Dark' : 'Light' }),
    );
  });

  it.each(['altKey', 'ctrlKey', 'metaKey'])('leaves arrow keys with %s held to the browser', modifier => {
    const onChange = vi.fn();
    wrap(<Segmented label="Theme" options={options} value="dark" onChange={onChange} />);
    const notPrevented = fireEvent.keyDown(screen.getByRole('radio', { name: 'Dark' }), {
      key: 'ArrowLeft',
      [modifier]: true,
    });
    expect(notPrevented).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps one tab stop on the first option when the value matches none', () => {
    wrap(<Segmented label="Theme" options={options} value={'other' as never} onChange={vi.fn()} />);
    expect(screen.getAllByRole('radio').map(radio => radio.tabIndex)).toEqual([0, -1, -1]);
  });

  it('ignores other keys', () => {
    const onChange = vi.fn();
    wrap(<Segmented label="Theme" options={options} value="dark" onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Dark' }), { key: 'a' });
    expect(onChange).not.toHaveBeenCalled();
  });
});
