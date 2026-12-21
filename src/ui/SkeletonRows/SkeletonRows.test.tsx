import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, expect, it, afterEach } from 'vitest';
import { SkeletonRows } from './SkeletonRows';

afterEach(cleanup);

const wrap = (ui: React.ReactElement) => render(<FluentProvider theme={webLightTheme}>{ui}</FluentProvider>);

describe('SkeletonRows', () => {
  it('is announced by its label', () => {
    wrap(<SkeletonRows count={3} label="Loading workouts" />);
    expect(screen.getByLabelText('Loading workouts')).toBeTruthy();
  });

  it('draws as many rows as asked', () => {
    const { container } = wrap(<SkeletonRows count={4} label="Loading" />);
    expect(container.querySelectorAll('.tl-SkeletonRows__row')).toHaveLength(4);
  });

  it('draws none for a count of zero', () => {
    const { container } = wrap(<SkeletonRows count={0} label="Loading" />);
    expect(container.querySelectorAll('.tl-SkeletonRows__row')).toHaveLength(0);
  });
});
