// Saves the Export my data zip where the person chooses: a save dialog on desktop, the system's "create document"
// screen on Android (both through the dialog plugin, written with the fs plugin), a download in the browser demo.
import { isTauri } from '@tauri-apps/api/core';
import { save } from '@tauri-apps/plugin-dialog';
import { writeFile } from '@tauri-apps/plugin-fs';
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
  URL.revokeObjectURL(url);
}

/** Saves `bytes` as `name`; false when the person closed the save screen without choosing a place. */
export async function saveExportFile(name: string, bytes: Uint8Array): Promise<boolean> {
  if (!isTauri()) {
    download(name, bytes);
    return true;
  }
  const path = await save({ defaultPath: name, filters: [{ name: 'Zip', extensions: ['zip'] }] });
  if (!path) return false;
  await writeFile(path, bytes);
  return true;
}
