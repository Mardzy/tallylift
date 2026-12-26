import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const invalidateAll = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('../data/hooks', () => ({ invalidateAll }));
vi.mock('./StoreProvider', () => ({ StoreProvider: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('./AppChat', () => ({ AppChat: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('./AppToaster', () => ({ AppToaster: () => null }));
vi.mock('./shell/StatusBarScrim', () => ({ StatusBarScrim: () => null }));
vi.mock('./useSystemBars', () => ({ useSystemBars: () => undefined }));
vi.mock('../ui/useTextFieldZoomStyles.styles', () => ({ useTextFieldZoomStyles: () => undefined }));
vi.mock('../shared/coach', () => ({ loadCoachKey: async () => undefined }));

import { AppProviders } from './AppProviders';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  invalidateAll.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('AppProviders', () => {
  it('reads everything again when the date turns on an open window (#822)', () => {
    vi.setSystemTime(new Date(2026, 11, 11, 23, 59));
    render(<AppProviders>x</AppProviders>);
    window.dispatchEvent(new Event('focus'));
    expect(invalidateAll).not.toHaveBeenCalled();
    vi.setSystemTime(new Date(2026, 11, 12, 0, 1));
    window.dispatchEvent(new Event('focus'));
    expect(invalidateAll).toHaveBeenCalledTimes(1);
  });
});
