// Exports renders of stories as PNGs, to look at without a full visual run (#278).
//
//   pnpm stories:shots <story-id | area> [--out <folder>]
//
// An id exports that story; an area (an id prefix such as `ui-button` or `features-train`) exports every story under
// it. Default folder `test-results/stories/`. Serves `storybook-static/` (building it first if missing) with
// Playwright's Chromium. Exits 1 if nothing matches or a story fails to render. Helpers live in `run-story.ts`.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { ensureBuilt, loadStories, parseArgs, runStory, selectStories, serveStatic, shotName } from './run-story.ts';

const USAGE = 'Usage: pnpm stories:shots <story-id | area> [--out <folder>]';

async function main(): Promise<void> {
  const { target, out } = parseArgs(process.argv.slice(2), USAGE);
  ensureBuilt();
  const stories = selectStories(loadStories(), target);
  if (stories.length === 0) throw new Error(`No story id or area matches "${target}".`);
  mkdirSync(out, { recursive: true });
  const { server, origin } = await serveStatic();
  const browser = await chromium.launch();
  let failed = 0;
  try {
    for (const story of stories) {
      // A fresh page per story, so one story's listeners and state can't leak into the next.
      const page = await browser.newPage();
      const shot = join(out, shotName(story.id));
      const result = await runStory(page, origin, story.id, shot);
      await page.close();
      if (!result.passed) failed++;
      console.log(`${result.passed ? 'ok  ' : 'FAIL'} ${shot}${result.reason ? `  (${result.reason})` : ''}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`${stories.length - failed} of ${stories.length} rendered into ${out}/`);
  process.exitCode = failed > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
