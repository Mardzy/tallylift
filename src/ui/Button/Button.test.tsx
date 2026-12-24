import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button, PRIMARY_ACTION_ATTRIBUTE } from './Button';

afterEach(cleanup);

const wrap = (ui: React.ReactElement) => render(<FluentProvider theme={webLightTheme}>{ui}</FluentProvider>);

describe('Button', () => {
  it('is a button named by its text and presses', () => {
    const onClick = vi.fn();
    wrap(<Button onClick={onClick}>Save</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('gives an icon-only button its name from aria-label and a different class from a text button', () => {
    wrap(
      <>
        <Button aria-label="Add" icon={<svg />} />
        <Button>Text</Button>
      </>,
    );
    const icon = screen.getByRole('button', { name: 'Add' });
    expect(icon.className).not.toBe(screen.getByRole('button', { name: 'Text' }).className);
  });

  it('marks a primary button, and only a primary one', () => {
    wrap(
      <>
        <Button appearance="primary">Log set</Button>
        <Button>Cancel</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Log set' }).hasAttribute(PRIMARY_ACTION_ATTRIBUTE)).toBe(true);
    expect(screen.getByRole('button', { name: 'Cancel' }).hasAttribute(PRIMARY_ACTION_ATTRIBUTE)).toBe(false);
  });

  it('keeps the caller className and works as a link', () => {
    wrap(
      <Button as="a" href="#/more" className="extra">
        More
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'More' });
    expect(link.getAttribute('href')).toBe('#/more');
    expect(link.className).toContain('extra');
  });

  it('gives an icon-only link text of its own, so the accessibility tree does not read its href', () => {
    wrap(<Button as="a" href="#/exercises/Barbell%20Back%20Squat/edit" aria-label="Back" icon={<svg />} />);
    const link = screen.getByRole('link', { name: 'Back' });
    expect(link.textContent).toBe('Back');
  });

  it('leaves the text of a link with a label alone', () => {
    wrap(
      <Button as="a" href="#/more" aria-label="Open more">
        More
      </Button>,
    );
    expect(screen.getByRole('link', { name: 'Open more' }).textContent).toBe('More');
  });
});
