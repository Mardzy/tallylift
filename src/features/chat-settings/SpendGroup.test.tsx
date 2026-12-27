import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SpendGroup } from './SpendGroup';
import { strings } from './strings';

describe('SpendGroup', () => {
  it('shows this month and the total, from the first day counted, with where the real bill is', () => {
    render(<SpendGroup month={0.421} total={3} since="2026-12-27" mirrored={false} />);
    expect(screen.getByText('$0.42')).toBeTruthy();
    expect(screen.getByText('$3.00')).toBeTruthy();
    expect(screen.getByText('Since 27 Dec 2026')).toBeTruthy();
    expect(screen.getByRole('link', { name: strings.spendConsole })).toBeTruthy();
  });

  it('says under a cent rather than nothing, and nothing when nothing was spent', () => {
    expect(strings.usd(0.004)).toBe('under $0.01');
    expect(strings.usd(0)).toBe('$0.00');
  });
});
