import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stubNoAnimation } from '../../ui/noAnimation';
import { unusualStrings } from './strings';
import { UnusualEntryDialog } from './UnusualEntryDialog';
import type { UnusualConfirm } from './useUnusualConfirm';

beforeAll(stubNoAnimation);
afterEach(cleanup);

const show = (over: Partial<UnusualConfirm> = {}) => {
  const confirm = {
    asking: true,
    kind: 'load',
    set: '99999 × 5',
    guard: vi.fn(),
    confirm: vi.fn(),
    cancel: vi.fn(),
    ...over,
  } as UnusualConfirm;
  render(
    <FluentProvider theme={webLightTheme}>
      <UnusualEntryDialog confirm={confirm} />
    </FluentProvider>,
  );
  return confirm;
};

describe('UnusualEntryDialog', () => {
  it('shows nothing until it is asked', () => {
    show({ asking: false });
    expect(screen.queryByText(unusualStrings.title)).toBeNull();
  });

  it('names the set and goes back without saving', () => {
    const c = show();
    expect(screen.getByText(unusualStrings.text({ kind: 'load', set: '99999 × 5' }))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: unusualStrings.cancel }));
    expect(c.cancel).toHaveBeenCalledOnce();
    expect(c.confirm).not.toHaveBeenCalled();
  });

  it('saves as typed when confirmed', () => {
    const c = show({ kind: 'reps', set: '60 × 1000' });
    fireEvent.click(screen.getByRole('button', { name: unusualStrings.confirm }));
    expect(c.confirm).toHaveBeenCalledOnce();
  });
});
