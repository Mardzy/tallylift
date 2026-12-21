import { Button, FluentProvider, webLightTheme } from '@fluentui/react-components';
import { render, screen, cleanup } from '@testing-library/react';
import { describe, expect, it, afterEach } from 'vitest';
import { EmptyState } from './EmptyState';

afterEach(cleanup);

const wrap = (ui: React.ReactElement) => render(<FluentProvider theme={webLightTheme}>{ui}</FluentProvider>);

describe('EmptyState', () => {
  it('shows a title heading, its text and one action', () => {
    wrap(<EmptyState title="No workouts yet" text="Log one to see it here." action={<Button>Go to Train</Button>} />);
    expect(screen.getByRole('heading', { name: 'No workouts yet' })).toBeTruthy();
    expect(screen.getByText('Log one to see it here.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Go to Train' })).toBeTruthy();
  });

  it('hides its icon from assistive technology', () => {
    const { container } = wrap(<EmptyState title="Empty" icon={<svg />} />);
    expect(container.querySelector('svg')!.parentElement!.getAttribute('aria-hidden')).toBe('true');
  });

  it('needs only a title', () => {
    wrap(<EmptyState title="Nothing here" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Nothing here' })).toBeTruthy();
  });
});
