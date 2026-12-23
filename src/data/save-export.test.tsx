import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveExportFile } from './save-export';

const tauri = vi.hoisted(() => ({ isTauri: vi.fn(() => true) }));
const dialog = vi.hoisted(() => ({ save: vi.fn() }));
const fs = vi.hoisted(() => ({ writeFile: vi.fn(), remove: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => tauri);
vi.mock('@tauri-apps/plugin-dialog', () => dialog);
vi.mock('@tauri-apps/plugin-fs', () => fs);

const bytes = new Uint8Array([1, 2, 3]);

beforeEach(() => {
  vi.clearAllMocks();
  tauri.isTauri.mockReturnValue(true);
});

describe('saveExportFile', () => {
  it('asks where to save, then writes the bytes there', async () => {
    dialog.save.mockResolvedValue('/Downloads/tallylift-2026-12-23.zip');
    expect(await saveExportFile('tallylift-2026-12-23.zip', bytes)).toBe(true);
    expect(dialog.save).toHaveBeenCalledWith(expect.objectContaining({ defaultPath: 'tallylift-2026-12-23.zip' }));
    expect(fs.writeFile).toHaveBeenCalledWith('/Downloads/tallylift-2026-12-23.zip', bytes);
  });

  it('writes nothing when the save screen is closed', async () => {
    dialog.save.mockResolvedValue(null);
    expect(await saveExportFile('a.zip', bytes)).toBe(false);
    expect(fs.writeFile).not.toHaveBeenCalled();
  });

  it('removes the empty file the save screen made when writing fails, and still reports the failure', async () => {
    dialog.save.mockResolvedValue('content://docs/a.zip');
    fs.writeFile.mockRejectedValue(new Error('disk full'));
    fs.remove.mockResolvedValue(undefined);
    await expect(saveExportFile('a.zip', bytes)).rejects.toThrow('disk full');
    expect(fs.remove).toHaveBeenCalledWith('content://docs/a.zip');
  });

  it('downloads the file in the browser', async () => {
    tauri.isTauri.mockReturnValue(false);
    URL.createObjectURL = vi.fn(() => 'blob:zip');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    expect(await saveExportFile('a.zip', bytes)).toBe(true);
    expect(click).toHaveBeenCalledOnce();
    expect(dialog.save).not.toHaveBeenCalled();
    click.mockRestore();
  });
});
