import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setSettings } from '../../shared/settings';
import { strings } from './strings';
import { useSettingsState } from './useSettingsState';

const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../toast', () => toast);

const changeFolder = vi.fn();
const resetSampleData = vi.fn();

beforeEach(() => {
  setSettings({ theme: 'light', units: 'metric', leftHanded: false });
  changeFolder.mockReset();
  resetSampleData.mockReset().mockResolvedValue(undefined);
  toast.showToast.mockClear();
});
afterEach(cleanup);

const setup = (sampleData = true) =>
  renderHook(() => useSettingsState({ dir: '(demo)', sampleData, changeFolder, resetSampleData }));

describe('useSettingsState', () => {
  it('changes theme, units and left-handed mode, and reads them back', () => {
    const { result } = setup();
    act(() => result.current.setTheme('dark'));
    act(() => result.current.setUnits('imperial'));
    act(() => result.current.setLeftHanded(null, { checked: true }));
    expect(result.current).toMatchObject({ theme: 'dark', units: 'imperial', leftHanded: true });
  });

  it('asks before anything is done, and Cancel does nothing', () => {
    const { result } = setup();
    act(() => result.current.askReset());
    expect(result.current.pending).toBe('reset');
    act(() => result.current.cancel());
    expect(result.current.pending).toBeNull();
    expect(resetSampleData).not.toHaveBeenCalled();
    expect(changeFolder).not.toHaveBeenCalled();
  });

  it('Reset, once confirmed, puts the sample data back and says so', async () => {
    const { result } = setup();
    act(() => result.current.askReset());
    await act(async () => result.current.confirm());
    expect(resetSampleData).toHaveBeenCalledOnce();
    expect(changeFolder).not.toHaveBeenCalled();
    expect(toast.showToast).toHaveBeenCalledWith(strings.settings.resetSampleDone);
    expect(result.current.pending).toBeNull();
  });

  it('a reset that fails shows the reason and no toast', async () => {
    resetSampleData.mockRejectedValue(new Error('disk full'));
    const { result } = setup();
    act(() => result.current.askReset());
    await act(async () => result.current.confirm());
    expect(result.current.failure).toBe(strings.settings.resetFailed({ message: 'disk full' }));
    expect(toast.showToast).not.toHaveBeenCalled();
  });

  it.each(['stop', 'folder'] as const)('%s, once confirmed, goes back to the welcome screen', async what => {
    const { result } = setup(what === 'stop');
    act(() => (what === 'stop' ? result.current.askStop() : result.current.askFolder()));
    await act(async () => result.current.confirm());
    expect(changeFolder).toHaveBeenCalledOnce();
    expect(resetSampleData).not.toHaveBeenCalled();
  });
});
