import { BROWSER_DIR, clearDemoFiles, writeDataDir } from '../../src/app/dataFolder';
import { dirFor, disconnect, useGitHubConfigStore } from '../../src/data/github-sync';
import { GOOD_TOKEN } from './fakeGitHub';
import { DISCLAIMER_KEY, DISCLAIMER_VERSION } from '../../src/shared/storage/disclaimerAck';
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
  // The data folder store read localStorage when the app's modules loaded, so it is told, not just the storage.
  writeDataDir(BROWSER_DIR);
  clearDemoFiles();
  setSettings({ units: 'metric' }); // the sample's targets read in kg, whatever the browser's region (the e2e runs en-GB)
  localStorage.setItem(DISCLAIMER_KEY, JSON.stringify({ version: DISCLAIMER_VERSION, at: '2026-12-01T09:00:00.000Z' }));
}

/**
 * A device that has never opened the app: no data folder, no GitHub connection (this story's, or the last story's, which
 * is still in memory), nothing saved but the settings, and the disclaimer not yet agreed, so the welcome screen shows.
 */
export function seedWelcome(): void {
  void disconnect().catch(() => undefined); // forgets the repo and token in memory, and stops a running sync
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('tallylift.') && key !== SETTINGS_KEY) localStorage.removeItem(key);
  }
  writeDataDir(null);
  clearDemoFiles();
  setSettings({ units: 'metric' });
}

/** The repository the fake GitHub holds. */
const REPO_REF = { owner: 'me', repo: 'training', branch: 'main' };

/**
 * A device already synced with the fake GitHub repository (`me/training`, `main`): the same as `seedWelcome`, then the
 * repository and its token are connected in memory and the data folder is the GitHub one, with the disclaimer agreed.
 * The app's first sync pulls the repository's files.
 */
export function seedConnected(): void {
  seedWelcome();
  localStorage.setItem(DISCLAIMER_KEY, JSON.stringify({ version: DISCLAIMER_VERSION, at: '2026-12-01T09:00:00.000Z' }));
  useGitHubConfigStore.setState({ config: { ...REPO_REF, token: GOOD_TOKEN } });
  writeDataDir(dirFor(REPO_REF));
}
