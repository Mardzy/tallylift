import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DeveloperPage } from './DeveloperPage';

afterEach(cleanup);

describe('DeveloperPage', () => {
  it('has the title and Back to the parent route', () => {
    render(
      <DeveloperPage title="Feature flags" back="#/more/settings">
        <p>Body</p>
      </DeveloperPage>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Feature flags' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back' }).getAttribute('data-href')).toBe('#/more/settings');
    expect(screen.getByText('Body')).toBeTruthy();
  });

  it('has no Back when the shell shows none', () => {
    render(
      <DeveloperPage title="Feature flags" back={null}>
        <p>Body</p>
      </DeveloperPage>,
    );
    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull();
  });
});
