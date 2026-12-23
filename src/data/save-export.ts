// Saves the Export my data zip where the person chooses: a save dialog on desktop, the system's "create document"
// screen on Android (both through the dialog plugin, written with the fs plugin), a download in the browser demo.
import { isTauri } from '@tauri-apps/api/core';
import { save } from '@tauri-apps/plugin-dialog';
import { remove, writeFile } from '@tauri-apps/plugin-fs';
import type { SkippedFile } from '../../lib/export-zip';

/** What an export left behind: the file name it was saved as, and the files it had to leave out. */
export interface ExportResult {
  name: string;
  skipped: SkippedFile[];
}

function download(name: string, bytes: Uint8Array): void {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/zip' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Saves `bytes` as `name`; false when the person closed the save screen without choosing a place. */
export async function saveExportFile(name: string, bytes: Uint8Array): Promise<boolean> {
  if (!isTauri()) {
    download(name, bytes);
    return true;
  }
  const path = await save({ defaultPath: name, filters: [{ name: 'Zip', extensions: ['zip'] }] });
  if (!path) return false;
  try {
    await writeFile(path, bytes);
  } catch (error) {
    // The save screen has already made an empty file at `path` (on desktop, picking an existing name replaced it
    // after the dialog's own overwrite prompt): take it away rather than leave a broken zip.
    await remove(path).catch(() => undefined);
    throw error;
  }
  return true;
}
