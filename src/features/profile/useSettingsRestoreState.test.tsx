import { act, cleanup, fireEvent, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { exportZip } from '../../../lib/export-zip';
import { memoryFs } from '../../../lib/store/memory-fs';
import { sampleFiles } from '../../data/sample';
import { useSettingsRestoreState } from './useSettingsRestoreState';

afterEach(cleanup);

const OWN = 'athletes/me/log/2026-12-20.md';

const restoreOver = async (sampleData: boolean) => {
  const fs = memoryFs(sampleFiles);
  const restored = vi.fn(async () => undefined);
  const open = () => fs;
  const { result } = renderHook(() => useSettingsRestoreState({ sampleData, restoreTarget: open, restored }));
  const zip = await exportZip(memoryFs({ '.coach.json': '{}', [OWN]: 'mine' }));
  await act(async () => {
    result.current.pick();
    const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
    fireEvent.change(input, { target: { files: [new File([zip.bytes as BlobPart], 'backup.zip')] } });
  });
  await waitFor(() => expect(result.current.pending).not.toBeNull());
  await act(async () => result.current.confirm());
  await waitFor(() => expect(restored).toHaveBeenCalledOnce());
  return Object.keys(fs.files).sort();
};

describe('useSettingsRestoreState', () => {
  it('over the sample data, leaves only the backup', async () => {
    expect(await restoreOver(true)).toEqual(['.coach.json', OWN]);
  });

  it("over the person's own data, removes nothing", async () => {
    expect(await restoreOver(false)).toEqual(expect.arrayContaining([...Object.keys(sampleFiles), OWN]));
  });
});
