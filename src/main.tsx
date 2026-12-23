import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fonts ship with the app (no Google Fonts request), so text looks the same offline, on Android and in screenshot tests.
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import { AppProviders } from './app/AppProviders';
import { Shell } from './app/shell';
import { loadGitHubToken } from './data/github-sync';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element');

// The GitHub token comes from the secret store before the data folder opens, so a synced folder finds it.
// loadGitHubToken never rejects and gives up after a few seconds, so a stalled keystore cannot leave a blank screen.
void loadGitHubToken().finally(() =>
  createRoot(root).render(
    <StrictMode>
      <AppProviders>
        <Shell />
      </AppProviders>
    </StrictMode>,
  ),
);
