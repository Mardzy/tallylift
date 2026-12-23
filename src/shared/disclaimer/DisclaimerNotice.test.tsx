import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { stubNoAnimation } from '../../ui/noAnimation';
import { DisclaimerNotice } from './DisclaimerNotice';

stubNoAnimation();
afterEach(cleanup);

describe('DisclaimerNotice', () => {
  it('says it is not medical advice and that Get started agrees to it', () => {
    render(<DisclaimerNotice />);
    const notice = screen.getByRole('region', { name: 'Before you start' });
    expect(notice.textContent).toMatch(/not medical advice/);
    expect(notice.textContent).toMatch(/at your own risk/);
    expect(notice.textContent).toMatch(/Get started/);
  });

  it('lets the person read the full text before agreeing', () => {
    render(<DisclaimerNotice />);
    fireEvent.click(screen.getByRole('button', { name: 'Read the full Health and safety text' }));
    expect(screen.getByText('Limit of liability')).toBeTruthy();
    expect(screen.getByText('The AI coach can be wrong')).toBeTruthy();
  });
});
