// Accessibility: axe-core's rules on every screen the visual spec photographs, in the same two modes, at phone size.
// A violation fails unless e2e/a11y/known.ts lists it; a listed one that no longer fires fails too, so the list only
// shrinks. Not covered: states the visual spec doesn't open (the log-set sheet, confirm dialogs, toasts, GitHub setup,
// the weight and measurement forms) and the other sizes; add a screen to SHOTS and both specs pick it up. axe finds a
// third to half of WCAG problems: keyboard order and screen-reader wording still need a manual pass.
import AxeBuilder from '@axe-core/playwright';
import { test, type Page } from '@playwright/test';
import { MODES, NOW, SHOTS, openShot, openStartChoice, openWelcome, tags } from '../visual/screens';
import { knownFor } from './known';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
/** Elements named in a failure message. */
const SHOWN_NODES = 3;

type Violation = Awaited<ReturnType<AxeBuilder['analyze']>>['violations'][number];

function describeViolation(v: Violation, screen: string, mode: string): string {
  const nodes = v.nodes.slice(0, SHOWN_NODES).map(n => `    ${n.target.join(' ')}\n      ${n.html}`);
  const more = v.nodes.length > SHOWN_NODES ? [`    ... and ${v.nodes.length - SHOWN_NODES} more`] : [];
  return [`${v.id} on ${screen} (${mode}): ${v.help} (${v.nodes.length} elements)`, ...nodes, ...more].join('\n');
}

async function scan(page: Page, screen: string, mode: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const known = knownFor(screen, mode);
  const fired = new Set(violations.map(v => v.id));
  const problems = [
    ...violations.filter(v => !known.some(k => k.rule === v.id)).map(v => describeViolation(v, screen, mode)),
    ...known
      .filter(k => !fired.has(k.rule))
      .map(
        k => `${k.rule} on ${screen} (${mode}) no longer fires: remove it from e2e/a11y/known.ts (was for ${k.issue})`,
      ),
  ];
  if (problems.length > 0) throw new Error(`${problems.length} accessibility problem(s):\n\n${problems.join('\n\n')}`);
}

for (const [mode, settings] of Object.entries(MODES)) {
  test.describe(mode, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(NOW);
      await page.addInitScript(s => localStorage.setItem('tallylift.settings', JSON.stringify(s)), settings);
    });

    test(`welcome ${mode}`, { tag: tags('@first-run') }, async ({ page }) => {
      await openWelcome(page);
      await scan(page, 'welcome', mode);
    });

    test(`start-choice ${mode}`, { tag: tags('@first-run') }, async ({ page }) => {
      await openStartChoice(page);
      await scan(page, 'start-choice', mode);
    });

    for (const shot of SHOTS) {
      test(`${shot.name} ${mode}`, { tag: tags(shot.tag) }, async ({ page }) => {
        await openShot(page, shot);
        await scan(page, shot.name, mode);
      });
    }
  });
}
