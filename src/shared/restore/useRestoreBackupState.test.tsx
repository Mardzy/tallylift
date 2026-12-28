import { act, cleanup, fireEvent, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { exportZip } from '../../../lib/export-zip';
import { memoryFs } from '../../../lib/store/memory-fs';
import { strings } from './strings';
import { useRestoreBackupState } from './useRestoreBackupState';

afterEach(cleanup);

const DAY = 'athletes/sam/log/2026-01-02.md';
const zipOf = async (files: Record<string, string>) =>
  new File([(await exportZip(memoryFs(files))).bytes as BlobPart], 'backup.zip');

const setup = (now: Record<string, string> = {}) => {
  const fs = memoryFs(now);
  const onRestored = vi.fn();
  const open = () => fs;
  const { result } = renderHook(() => useRestoreBackupState({ open, onRestored }));
  const choose = (file: File) =>
    act(async () => {
      result.current.pick();
      const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
      fireEvent.change(input, { target: { files: [file] } });
    });
  return { fs, onRestored, result, choose };
};

describe('useRestoreBackupState', () => {
  it('asks first, and Cancel changes nothing', async () => {
    const { fs, onRestored, result, choose } = setup({ [DAY]: 'now' });
    await choose(await zipOf({ [DAY]: 'backup' }));
    await waitFor(() => expect(result.current.pending).toMatchObject({ name: 'backup.zip', replaced: 1, days: 1 }));
    act(() => result.current.cancel());
    expect(result.current.pending).toBeNull();
    expect(fs.files).toEqual({ [DAY]: 'now' });
    expect(onRestored).not.toHaveBeenCalled();
  });

  it('writes the backup once confirmed', async () => {
    const { fs, onRestored, result, choose } = setup({ [DAY]: 'now' });
    await choose(await zipOf({ [DAY]: 'backup' }));
    await waitFor(() => expect(result.current.pending).not.toBeNull());
    await act(async () => result.current.confirm());
    await waitFor(() => expect(onRestored).toHaveBeenCalledOnce());
    expect(fs.files).toEqual({ [DAY]: 'backup' });
  });

  it('a refused zip says why and changes nothing', async () => {
    const { fs, result, choose } = setup({ [DAY]: 'now' });
    await choose(new File(['not a zip'], 'x.zip'));
    await waitFor(() => expect(result.current.failure).toBe(strings.errors.not_a_zip));
    expect(result.current.pending).toBeNull();
    expect(fs.files).toEqual({ [DAY]: 'now' });
  });
});
