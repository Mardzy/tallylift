import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CoachPage } from './CoachPage';

afterEach(cleanup);

describe('CoachPage', () => {
  it('has the title and Back to the parent route', () => {
    render(
      <CoachPage title="AI coach" back="#/more">
        <p>Body</p>
      </CoachPage>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'AI coach' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more');
    expect(screen.getByText('Body')).toBeTruthy();
  });

  it('has no Back when the shell shows none', () => {
    render(
      <CoachPage title="AI coach" back={null}>
        <p>Body</p>
      </CoachPage>,
    );
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });
});
