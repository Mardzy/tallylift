import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AboutScreen } from './AboutScreen';

afterEach(cleanup);

describe('AboutScreen', () => {
  it('has Back to its parent when it is given one', () => {
    render(<AboutScreen back="#/more" />);
    expect(screen.getByRole('heading', { level: 1, name: 'About' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('#/more');
  });

  it('has no Back when the shell shows none', () => {
    render(<AboutScreen back={null} />);
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });

  it('shows the credits, with the inspiration as a link', () => {
    render(<AboutScreen back={null} />);
    expect(screen.getByRole('region', { name: 'Credits' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Inspired by/ })).toBeTruthy();
    expect(screen.getByText(/A training log that keeps your data in plain files/)).toBeTruthy();
  });
});
