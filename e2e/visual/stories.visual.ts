// Visual regression for the Storybook stories (src/**/*.stories.tsx): the stories are the one source for docs, review
// and these screenshots, so they cannot disagree. Reads storybook-static/index.json (`pnpm build-storybook`) and shoots
// every story tagged `visual` in light and in dark + left-handed. Tag a story `!visual` to leave it out.
// By default a story is shot at phone and laptop (`visual-phone`, `visual-laptop`); `parameters.visual.sizes: 'all'`
// shoots it at every size in sizes.ts. The story id is the screenshot name: renaming a story renames its baseline.
// Baselines come from the "update screenshots" workflow, like every other (e2e/README.md#visual-regression).
import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const INDEX = 'storybook-static/index.json';
const STORYBOOK = 'http://localhost:6006';
const MODES = {
  light: 'theme:light;leftHanded:false',
  'dark-left': 'theme:dark;leftHanded:true',
} as const;
/** The projects every story is shot at; `parameters.visual.sizes: 'all'` adds the rest. */
const DEFAULT_SIZES = ['visual-phone', 'visual-laptop'];
const DONE = ['finished', 'errored', 'aborted'];

type Entry = { id: string; type: string; tags?: string[] };

const stories = (): Entry[] => {
  if (!existsSync(INDEX)) {
    // Locally, `pnpm visual` runs the screens without a Storybook build; in CI a missing build must fail.
    if (process.env.CI) throw new Error(`${INDEX} is missing: run "pnpm build-storybook" before the stories.`);
    return [];
  }
  const { entries } = JSON.parse(readFileSync(INDEX, 'utf8')) as { entries: Record<string, Entry> };
  return Object.values(entries).filter(e => e.type === 'story' && e.tags?.includes('visual'));
};

for (const story of stories()) {
  for (const [mode, globals] of Object.entries(MODES)) {
    test(`story ${story.id} ${mode}`, { tag: ['@stories', '@key'] }, async ({ page }, info) => {
      await page.goto(`${STORYBOOK}/iframe.html?id=${story.id}&viewMode=story&globals=${globals}`);
      // The story is rendered once its `play` function has finished (or thrown, which fails the test below).
      await page.waitForFunction((done: string[]) => {
        const preview = (window as unknown as { __STORYBOOK_PREVIEW__?: { currentRender?: { phase?: string } } })
          .__STORYBOOK_PREVIEW__;
        return done.includes(preview?.currentRender?.phase ?? '');
      }, DONE);
      const { phase, sizes } = await page.evaluate(() => {
        const render = (
          window as unknown as {
            __STORYBOOK_PREVIEW__: {
              currentRender: { phase: string; story: { parameters: { visual?: { sizes?: string } } } };
            };
          }
        ).__STORYBOOK_PREVIEW__.currentRender;
        return { phase: render.phase, sizes: render.story.parameters.visual?.sizes };
      });
      expect(phase, 'the story rendered and its play function finished').toBe('finished');
      test.skip(
        sizes !== 'all' && !DEFAULT_SIZES.includes(info.project.name),
        'shot at phone and laptop unless sizes: all',
      );
      await page.evaluate(() => document.fonts.ready);
      // Nothing is hovered: the pointer sits where nothing is interactive (same reason as screens.visual.ts).
      await page.mouse.move(0, 0);
      await expect(page).toHaveScreenshot(['stories', `${story.id}-${mode}.png`], { fullPage: true });
    });
  }
}
