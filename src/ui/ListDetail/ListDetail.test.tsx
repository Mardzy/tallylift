import { render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ListDetail } from './ListDetail';
import { stubMatchMedia } from './stubMatchMedia';

afterEach(cleanup);

afterEach(() => vi.unstubAllGlobals());

const panes = (showDetail: boolean) =>
  render(<ListDetail list={<p>The list</p>} detail={<p>The detail</p>} showDetail={showDetail} />);

describe('ListDetail', () => {
  it('at 360 px shows only the list when no detail is open', () => {
    stubMatchMedia(360);
    panes(false);
    expect(screen.getByText('The list')).toBeTruthy();
    expect(screen.queryByText('The detail')).toBeNull();
  });

  it('at 360 px shows only the detail when it is open', () => {
    stubMatchMedia(360);
    panes(true);
    expect(screen.getByText('The detail')).toBeTruthy();
    expect(screen.queryByText('The list')).toBeNull();
  });

  it('at 1280 px shows both, whichever is open', () => {
    stubMatchMedia(1280);
    panes(false);
    expect(screen.getByText('The list')).toBeTruthy();
    expect(screen.getByText('The detail')).toBeTruthy();
  });

  it('changes panes as the window grows', () => {
    const win = stubMatchMedia(360);
    const { rerender } = panes(true);
    expect(screen.queryByText('The list')).toBeNull();
    win.setWidth(1280);
    rerender(<ListDetail list={<p>The list</p>} detail={<p>The detail</p>} showDetail />);
    expect(screen.getByText('The list')).toBeTruthy();
  });
});
