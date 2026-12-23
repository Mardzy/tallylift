import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CrashBoundary } from './CrashBoundary';

afterEach(cleanup);

function Bomb({ explode }: { explode: boolean }) {
  if (explode) throw new Error('boom');
  return <p>fine</p>;
}

const fallback = (error: Error) => <p>caught {error.message}</p>;

describe('CrashBoundary', () => {
  it('shows the children while nothing throws', () => {
    render(
      <CrashBoundary fallback={fallback}>
        <Bomb explode={false} />
      </CrashBoundary>,
    );
    expect(screen.getByText('fine')).toBeTruthy();
  });

  it('shows the fallback with the error that was thrown', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <CrashBoundary fallback={fallback}>
        <Bomb explode />
      </CrashBoundary>,
    );
    expect(screen.getByText('caught boom')).toBeTruthy();
  });

  it('tries the children again when the reset key changes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { rerender } = render(
      <CrashBoundary fallback={fallback} resetKey="a">
        <Bomb explode />
      </CrashBoundary>,
    );
    expect(screen.getByText('caught boom')).toBeTruthy();
    rerender(
      <CrashBoundary fallback={fallback} resetKey="b">
        <Bomb explode={false} />
      </CrashBoundary>,
    );
    expect(screen.getByText('fine')).toBeTruthy();
  });
});
