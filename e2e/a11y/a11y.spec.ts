// Accessibility: axe-core on every screen the visual spec photographs, in both modes, at phone size. Fails on a
// violation that is not in known.ts, and on a known one that has gone. Run it with `pnpm a11y`.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { heading, startSample } from '../helpers';
import { MODES, NOW, SHOTS } from '../visual/screens';
import { KNOWN } from './known';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/**
 * Fluent's focus manager (Tabster) puts two focusable, aria-hidden `<i>` guards at each end of every focus trap. They
 * are the library's own, always present, and axe reports them as `aria-hidden-focus` on nearly every screen.
 */
const TABSTER_DUMMY = 'i[data-tabster-dummy]';

type Result = Awaited<ReturnType<AxeBuilder['analyze']>>;

/** One line per violated rule, with the first few elements, for the failure message. */
const describe = (violations: Result['violations']) =>
  violations
    .map(v => {
      const els = v.nodes.slice(0, 3).map(n => `    ${n.target.join(' ')}\n      ${n.html.slice(0, 120)}`);
      return `  ${v.id} (${v.impact}, ${v.nodes.length} elements): ${v.help}\n${els.join('\n')}`;
    })
    .join('\n');

/** Scan the page and compare with the known list for this screen and mode. */
const scan = async (page: Parameters<Parameters<typeof test>[2]>[0]['page'], screen: string, mode: string) => {
  // Sheets fade in and buttons change colour over a transition: scan only once nothing is animating, or the result
  // depends on the moment (a half-faded button fails contrast, a half-open sheet has not yet hidden the page behind).
  await page.evaluate(
    () =>
      new Promise<void>(resolve => {
        const end = performance.now() + 3000;
        const tick = () => {
          const running = document.getAnimations().some(a => a.effect?.getComputedTiming().iterations !== Infinity);
          if (!running || performance.now() > end) resolve();
          else requestAnimationFrame(tick);
        };
        tick();
      }),
  );
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).exclude(TABSTER_DUMMY).analyze();
  const key = (rule: string) => `${rule} ${screen} ${mode}`;
  const unknown = violations.filter(v => !(key(v.id) in KNOWN));
  const fired = new Set(violations.map(v => key(v.id)));
  const gone = Object.keys(KNOWN).filter(k => k.endsWith(` ${screen} ${mode}`) && !fired.has(k));
  const problems = [
    unknown.length ? `New violations on ${screen} (${mode}):\n${describe(unknown)}` : '',
    gone.length ? `No longer fires, remove from e2e/a11y/known.ts: ${gone.join(', ')}` : '',
  ].filter(Boolean);
  expect(problems, problems.join('\n')).toEqual([]);
};

test('known.ts lists only screens and modes that are scanned', () => {
  const screens = new Set(['welcome', 'start-choice', ...SHOTS.map(s => s.name)]);
  const stale = Object.keys(KNOWN).filter(key => {
    const [, screen = '', mode = ''] = key.split(' ');
    return !screens.has(screen) || !(mode in MODES);
  });
  expect(stale, 'remove these from e2e/a11y/known.ts: their screen is no longer scanned').toEqual([]);
});

for (const [mode, settings] of Object.entries(MODES)) {
  test.describe(mode, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(NOW);
      // The app drops its fades and slides for this setting, so no scan catches a half-faded control (the AI button fades
      // while it yields to a screen, and a half-faded label failed contrast on a slow runner).
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(s => localStorage.setItem('tallylift.settings', JSON.stringify(s)), settings);
    });

    test(`welcome ${mode}`, async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
      await scan(page, 'welcome', mode);
    });

    test(`start-choice ${mode}`, async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Get started' }).click();
      await expect(page.getByRole('button', { name: 'Build my split' })).toBeVisible();
      await scan(page, 'start-choice', mode);
    });

    for (const s of SHOTS) {
      test(`${s.name} ${mode}`, async ({ page }) => {
        test.skip(s.skipFrom !== undefined && page.viewportSize()!.width >= s.skipFrom, 'never shown at this width');
        await page.goto('/');
        await startSample(page);
        await expect(heading(page)).toContainText('Underhand Lat Pulldown');
        await s.open(page);
        await page.evaluate(() => document.fonts.ready);
        await scan(page, s.name, mode);
      });
    }
  });
}
