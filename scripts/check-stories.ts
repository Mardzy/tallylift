// Loads every story in the built Storybook, runs its `play` steps and fails if any does not pass. CI runs it, so a
// story that stops loading is caught before it is published.
//
//   pnpm stories:check
//
// The unit test `test/stories-render.test.tsx` renders stories without a browser and never runs `play`.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { DEFAULT_OUT, ensureBuilt, loadStories, runStory, serveStatic, shotName } from './run-story.ts';

const WORKERS = 4;

async function main(): Promise<void> {
  ensureBuilt();
  const queue = loadStories();
  const total = queue.length;
  if (total === 0) throw new Error('No stories found');
  mkdirSync(DEFAULT_OUT, { recursive: true });
  const { server, origin } = await serveStatic();
  const browser = await chromium.launch();
  const failed: string[] = [];
  const work = async () => {
    for (let story = queue.shift(); story; story = queue.shift()) {
      // A page each: nothing one story leaves behind reaches the next.
      const context = await browser.newContext();
      const shot = join(DEFAULT_OUT, shotName(story.id));
      const result = await runStory(await context.newPage(), origin, story.id, shot);
      if (!result.passed) failed.push(`${story.id}\n  ${result.reason?.split('\n')[0]}`);
      await context.close();
    }
  };
  try {
    await Promise.all(Array.from({ length: WORKERS }, work));
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`${total - failed.length} of ${total} stories passed`);
  if (failed.length > 0) {
    console.log(`FAILED:\n${failed.join('\n')}`);
    process.exitCode = 1;
  }
}

await main();
