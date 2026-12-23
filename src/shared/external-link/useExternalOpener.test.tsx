import { act, renderHook } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { showToast } from '../../toast';
import { externalLinkStrings } from './strings';
import { useExternalOpener } from './useExternalOpener';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => true) }));
vi.mock('@tauri-apps/api/core', () => tauri);
const opener = vi.hoisted(() => ({ openUrl: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@tauri-apps/plugin-opener', () => opener);
vi.mock('../../toast', () => ({ showToast: vi.fn() }));

afterEach(() => {
  tauri.isTauri.mockReturnValue(true);
  vi.clearAllMocks();
});

describe('useExternalOpener', () => {
  it('open hands an https page to the opener', () => {
    const { result } = renderHook(() => useExternalOpener('https://example.com'));
    act(() => result.current.open());
    expect(opener.openUrl).toHaveBeenCalledWith('https://example.com');
  });
  it('open says so in a toast for an http page', async () => {
    const { result } = renderHook(() => useExternalOpener('http://example.com'));
    act(() => result.current.open());
    await vi.waitFor(() => expect(showToast).toHaveBeenCalledWith(externalLinkStrings.openFailed));
  });
  it('a link click is handled in the app and left alone in a browser', () => {
    const { result } = renderHook(() => useExternalOpener('https://example.com'));
    const preventDefault = vi.fn();
    result.current.onLinkClick({ preventDefault } as unknown as React.MouseEvent);
    expect(preventDefault).toHaveBeenCalled();
    tauri.isTauri.mockReturnValue(false);
    preventDefault.mockClear();
    result.current.onLinkClick({ preventDefault } as unknown as React.MouseEvent);
    expect(preventDefault).not.toHaveBeenCalled();
  });
});
