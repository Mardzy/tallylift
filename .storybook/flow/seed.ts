import { BROWSER_DIR, clearDemoFiles, writeDataDir } from '../../src/app/dataFolder';
import { DISCLAIMER_KEY, DISCLAIMER_VERSION } from '../../src/shared/storage/disclaimerAck';
import { clearDraft } from '../../src/shared/onboarding';
import { SETTINGS_KEY, setSettings } from '../../src/shared/settings';

/**
 * Put the browser demo back to the bundled sample data (athlete Sam): forget every saved key the app wrote, except the
 * settings, which keep the theme and hand the toolbar controls but are set to kg (the sample's targets are in kg),
 * then open the demo folder with the disclaimer agreed. The demo store starts from the bundled sample data when it
 * finds no saved files.
 */
export function seedSampleData(): void {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('tallylift.') && key !== SETTINGS_KEY) localStorage.removeItem(key);
  }
  // The builder's draft lives in a store that outlives the keys (Storybook switches stories without a reload).
  clearDraft();
  // The data folder store read localStorage when the app's modules loaded, so it is told, not just the storage.
  writeDataDir(BROWSER_DIR);
  clearDemoFiles();
  setSettings({ units: 'metric' }); // the sample's targets read in kg, whatever the browser's region (the e2e runs en-GB)
  localStorage.setItem(DISCLAIMER_KEY, JSON.stringify({ version: DISCLAIMER_VERSION, at: '2026-12-01T09:00:00.000Z' }));
}
