// A mocked Claude for the AI coach's e2e tests (#174): `api.anthropic.com` never sees a request, no key is real.
// `mockChat` installs the shared stand-in for `fetch` (src/shared/testing/chatMock.ts, which the screen stories use too)
// and keeps every request body so a test can check what was sent.
import type { Page } from '@playwright/test';
import {
  COACH_KEY_SLOT,
  COACH_SETTINGS_SLOT,
  MOCK_COACH_KEY,
  MOCK_COACH_SETTINGS,
  installChatMock,
  type CannedReply,
  type ChatMockWindow,
  type ChatRequest,
} from '../src/shared/testing/chatMock';

export type { CannedReply };

export interface ChatMock {
  /** The bodies of the requests made so far, parsed. */
  requests: () => Promise<ChatRequest[]>;
}

/**
 * Install the mock and a saved key, then reload so the app starts with both. Call after the page has loaded; the mock
 * keeps its place in the script across reloads, so a test reloads only before sending.
 */
export async function mockChat(page: Page, replies: CannedReply[], options: { key?: boolean } = {}): Promise<ChatMock> {
  if (options.key ?? true) {
    await page.addInitScript(
      ({ settingsSlot, settings, keySlot, key }) => {
        localStorage.setItem(settingsSlot, settings);
        localStorage.setItem(keySlot, key);
      },
      {
        settingsSlot: COACH_SETTINGS_SLOT,
        settings: MOCK_COACH_SETTINGS,
        keySlot: COACH_KEY_SLOT,
        key: MOCK_COACH_KEY,
      },
    );
  }
  await page.addInitScript(installChatMock, replies);
  await page.reload();
  return {
    requests: () => page.evaluate(() => (window as unknown as ChatMockWindow).__chatRequests),
  };
}
