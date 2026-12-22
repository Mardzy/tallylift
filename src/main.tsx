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
import { ChatFrame } from './features/chat';
import { Shell } from './app/shell';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element');

createRoot(root).render(
  <StrictMode>
    <AppProviders>
      <ChatFrame>
        <Shell />
      </ChatFrame>
    </AppProviders>
  </StrictMode>,
);
