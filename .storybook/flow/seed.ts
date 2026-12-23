import { BROWSER_DIR, DATA_DIR_KEY } from '../../src/app/dataFolder';
import { DISCLAIMER_KEY, DISCLAIMER_VERSION } from '../../src/shared/storage/disclaimerAck';
import { SETTINGS_KEY } from '../../src/shared/settings';

/**
 * Put the browser demo back to the bundled sample data (athlete Sam): forget every saved key the app wrote, except the
 * theme and hand settings the toolbar controls, then open the demo folder with the disclaimer agreed. The demo store
 * starts from the bundled sample data when it finds no saved files.
 */
export function seedSampleData(): void {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('tallylift.') && key !== SETTINGS_KEY) localStorage.removeItem(key);
  }
  localStorage.setItem(DATA_DIR_KEY, BROWSER_DIR);
  localStorage.setItem(DISCLAIMER_KEY, JSON.stringify({ version: DISCLAIMER_VERSION, at: '2026-12-01T09:00:00.000Z' }));
}
