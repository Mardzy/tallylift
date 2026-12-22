import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DisclaimerNotice } from './DisclaimerNotice';

afterEach(cleanup);

describe('DisclaimerNotice', () => {
  it('says it is not medical advice and that Get started agrees to it', () => {
    render(<DisclaimerNotice />);
    const notice = screen.getByRole('region', { name: 'Before you start' });
    expect(notice.textContent).toMatch(/not medical advice/);
    expect(notice.textContent).toMatch(/at your own risk/);
    expect(notice.textContent).toMatch(/Get started/);
  });
});
