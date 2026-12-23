import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SettingsSyncLink } from './SettingsSyncLink';

afterEach(cleanup);

describe('SettingsSyncLink', () => {
  it('is one row that opens the sync screen', () => {
    render(<SettingsSyncLink />);
    expect(screen.getByRole('link', { name: /^GitHub\ sync/ }).getAttribute('href')).toBe('#/more/sync');
  });
});
