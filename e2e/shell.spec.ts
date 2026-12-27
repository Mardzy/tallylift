import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { DISCLAIMER_VERSION } from '../src/shared/storage/disclaimerAck';
import { APP_VERSION, appHooks, clearErrors, forceCrash, more, heading, openEx } from './helpers';

type BoundingBox = NonNullable<Awaited<ReturnType<Locator['boundingBox']>>>;
/** A visible element's box. `boundingBox()` alone is null while the layout is still settling after a resize or reload. */
async function box(locator: Locator): Promise<BoundingBox> {
  await expect(locator).toBeVisible();
  const found: { current: BoundingBox | null } = { current: null };
  await expect.poll(async () => (found.current = await locator.boundingBox())).not.toBeNull();
  return found.current!;
}

// Silo: App shell and navigation. Run alone with `pnpm e2e --grep @shell`.
appHooks();

test.describe('App shell and navigation', { tag: '@shell' }, () => {
  test.describe('app shell and navigation', () => {
    test('first run: designed setup screen with clear options; sample data opens Today', async ({ browser }) => {
      const page = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
      await page.goto('/');
      await expect(page.locator('header')).toContainText('TallyLift');
      await expect(page.getByText('Log sets fast. Your data stays yours.')).toBeVisible();
      await page.getByRole('button', { name: 'Get started' }).click();
      await expect(page.getByRole('button', { name: 'Try with sample data' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Use an existing data folder' })).toHaveCount(0); // folder access is app-only
      expect((await box(page.getByRole('button', { name: 'Try with sample data' }))).height).toBeGreaterThanOrEqual(48);
      expect(await page.locator('body').innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
      await page.getByRole('button', { name: 'Try with sample data' }).click();
      await expect(heading(page)).toContainText('Underhand Lat Pulldown');
      await expect(page).toHaveURL(/#\/today$|\/$/);
    });

    test('bottom navigation reaches every screen, with 48 px targets at 360 px, and More lists the rest', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      const nav = page.getByRole('navigation', { name: 'Main' });
      await expect(nav.getByRole('link')).toHaveCount(3);
      for (const name of ['Train', 'Results', 'More']) {
        const b = await box(nav.getByRole('link', { name: new RegExp(`^${name}`) }));
        expect(b.height).toBeGreaterThanOrEqual(48);
        expect(b.x + b.width).toBeLessThanOrEqual(360);
      }
      await more(page, /^Splits/);
      await expect(nav.getByRole('link', { name: 'More', exact: true })).toHaveAttribute('aria-current', 'page'); // More stays active on its child routes
      await expect(page.getByRole('link', { name: /^Pull A/ })).toContainText('Cable Curl');
      await more(page, /^Exercises/);
      await expect(page.getByLabel('Search exercises')).toBeVisible();
      await nav.getByRole('link', { name: 'Results' }).click();
      const day = page.getByRole('main').locator('a[href="#/history/2026-12-08"]');
      await expect(day).toBeVisible();
      await day.click(); // opens that day as a past workout, under Results
      await expect(page.getByRole('region', { name: 'Past workout' })).toContainText("Dec. 8 '26");
      await expect(nav.getByRole('link', { name: 'Results' })).toHaveAttribute('aria-current', 'page');
      await more(page, /^Profile/);
      await expect(page.getByRole('region', { name: 'Measurements' })).toBeVisible();
      await more(page, /^Settings/);
      await expect(page.getByRole('region', { name: 'Data' })).toBeVisible();
      await page.goBack(); // the browser's back button walks the history: More, then Profile
      await expect(page.getByRole('heading', { level: 1, name: 'More' })).toBeVisible();
      await page.goBack();
      await expect(page.getByRole('region', { name: 'Measurements' })).toBeVisible();
    });

    test('a tab opens at its top after scrolling another, and Back keeps the position', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 400 });
      await page.goto('/#/today');
      await page.evaluate(() => window.scrollTo(0, 150));
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
      await page.getByRole('navigation').getByRole('link', { name: 'Results' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Results' })).toBeInViewport();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      await page.goBack();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    });

    test('deep links open the right screen, and the toast shows at the top of the screen', async ({ page }) => {
      await page.goto('/#/splits');
      await expect(page.locator('header')).toContainText('Splits');
      await page.goto('/#/profile/quick-add');
      await expect(page.getByRole('button', { name: 'Save set' })).toBeVisible();
      await page.goto('/#/exercises/new');
      await page.getByLabel(/^Name/).fill('Toast Check');
      await page.getByRole('button', { name: 'Add exercise' }).click();
      const toast = await box(page.getByRole('status', { name: 'Notification' }));
      expect(toast.y).toBeLessThan(page.viewportSize()!.height / 4);
    });

    test('Tab from Undo on a toast moves on, and the toast goes away', async ({ page }) => {
      await page.goto('/#/train');
      await page.getByRole('button', { name: 'Log set 1' }).click();
      const undo = page.getByRole('status', { name: 'Notification' }).getByRole('button', { name: 'Undo' });
      await undo.focus();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('status', { name: 'Notification' })).toHaveCount(0);
      expect(await page.evaluate(() => document.activeElement?.closest('[role="status"]') ?? null)).toBeNull();
    });

    test('stop using sample data (in Settings, not Profile) returns to setup', async ({ page }) => {
      await more(page, /^Profile/);
      await expect(page.getByRole('button', { name: 'Stop using sample data' })).toHaveCount(0);
      await more(page, /^Settings/);
      await page.getByRole('button', { name: 'Stop using sample data' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Stop using sample data' }).click();
      await page.getByRole('button', { name: 'Get started' }).click();
      await expect(page.getByRole('button', { name: 'Try with sample data' })).toBeVisible();
    });
  });

  test.describe('route table', () => {
    const enc = encodeURIComponent;
    // Every row of the route table: the hash, text its header shows, and the tab that stays highlighted.
    const ROUTES: [hash: string, header: string | RegExp, tab: 'Train' | 'Results' | 'More'][] = [
      ['today', 'Pull A', 'Train'],
      ['oneoff', 'Log a workout', 'Train'],
      ['history', 'Results', 'Results'],
      ['history/2026-12-08', "Dec. 8 '26", 'Results'],
      ['history/review/2026-W50', 'Week 50, 2026', 'Results'],
      ['splits', 'Splits', 'More'],
      ['splits/~edit', 'Edit split', 'More'],
      ['splits/new', 'Add session', 'More'],
      [`splits/${enc('Pull A')}`, 'Pull A', 'More'],
      [`splits/${enc('Pull A')}/edit`, 'Edit session', 'More'],
      [`splits/${enc('Pull A')}/slot/0-0`, 'Edit exercise', 'More'],
      ['build', 'Build my split', 'More'],
      ['splits/~popular', 'Popular workout splits', 'More'],
      ['exercises', 'Exercises', 'More'],
      ['exercises/new', 'Add exercise', 'More'],
      [`exercises/${enc('Underhand Lat Pulldown')}`, 'Underhand Lat Pulldown', 'More'],
      [`exercises/${enc('Underhand Lat Pulldown')}/edit`, 'Edit exercise', 'More'],
      ['profile', 'Profile', 'More'],
      ['profile/edit', 'Edit profile', 'More'],
      ['profile/weight/new', 'Add bodyweight', 'More'],
      ['profile/measurements/new', 'Add measurements', 'More'],
      ['more/settings', 'Settings', 'More'],
      ['profile/quick-add', 'Quick add', 'More'],
      ['more', 'More', 'More'],
      ['more/about', 'About', 'More'],
    ];
    const current = (page: Page) => page.getByRole('navigation', { name: 'Main' }).locator('[aria-current=page]');

    test('every route opens its screen with the right tab highlighted', async ({ page }) => {
      for (const [route, header, tab] of ROUTES) {
        await page.goto(`/#/${route}`);
        await expect(page.locator('header').first(), route).toContainText(header);
        await expect(page).toHaveURL(new RegExp(`#/${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
        await expect(current(page), route).toHaveCount(1);
        await expect(current(page), route).toHaveAccessibleName(tab);
      }
    });

    test('old and unknown links redirect to Train, and leave no history entry behind', async ({ page }) => {
      await page.goto('/#/history');
      for (const old of ['sessions', 'sessions/Pull%20A', 'nope', 'today/extra', 'history/2026-12-08/extra', '']) {
        await page.goto(`/#/${old}`);
        await expect(page, old).toHaveURL(/#\/today$/);
        await expect(page.getByText('Friday 11 December')).toBeVisible(); // Train shows the day under its title
        await expect(current(page)).toHaveAccessibleName('Train');
      }
      await page.evaluate(() => {
        location.hash = '#/history';
      });
      await expect(current(page)).toHaveAccessibleName('Results');
      await page.evaluate(() => {
        location.hash = '#/sessions';
      }); // an in-app link to an old route
      await expect(page).toHaveURL(/#\/today$/);
      await page.goBack(); // the redirect replaced #/sessions, so back lands on Results, not the old link
      await expect(page).toHaveURL(/#\/history$/);
      await expect(current(page)).toHaveAccessibleName('Results');
    });

    test('the old Settings links land on the new paths, without a history entry', async ({ page }) => {
      for (const [old, now] of [
        ['profile/settings', 'more/settings'],
        ['profile/settings/developer', 'more/settings/developer'],
      ]) {
        await page.goto(`/#/${old}`);
        await expect(page, old).toHaveURL(new RegExp(`#/${now}$`));
        await expect(current(page)).toHaveAccessibleName('More');
      }
    });

    test("back and forward walk through tabs and More's screens, moving the highlight", async ({ page }) => {
      const nav = page.getByRole('navigation', { name: 'Main' });
      await nav.getByRole('link', { name: 'Results' }).click();
      await more(page, /^Splits/);
      await page.getByRole('link', { name: /^Pull A/ }).click();
      await expect(page.locator('header').first()).toContainText('Pull A');
      await page.goBack();
      await expect(page.locator('header').first()).toContainText('Splits');
      await expect(current(page)).toHaveAccessibleName('More');
      await page.goBack();
      await expect(page.locator('header').first()).toContainText('More'); // the More screen the Splits link was tapped on
      await page.goBack();
      await expect(page.locator('header').first()).toContainText('Results');
      await expect(current(page)).toHaveAccessibleName('Results');
      await page.goBack();
      await expect(current(page)).toHaveAccessibleName('Train');
      await page.goForward();
      await expect(current(page)).toHaveAccessibleName('Results');
    });
  });

  test.describe('More screen', () => {
    const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
    const rows = [
      ['Profile', '#/profile'],
      ['Quick add', '#/profile/quick-add'],
      ['Splits', '#/splits'],
      ['Exercises', '#/exercises'],
      ['Settings', '#/more/settings'],
      ['GitHub sync', '#/more/sync'],
      ['AI coach', '#/more/coach'],
      ['About', '#/more/about'],
    ] as const;

    test('the More tab opens a grouped list: every row a 48 px link to its screen', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      const tab = nav(page).getByRole('link', { name: 'More', exact: true });
      await expect(tab.locator('svg')).toBeVisible();
      const b = await box(tab);
      expect(b.x + b.width).toBeGreaterThan(360 - 130); // the last of three, at the bottom right
      await tab.click();
      await expect(page).toHaveURL(/#\/more$/);
      await expect(page.getByRole('heading', { level: 1, name: 'More' })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2 })).toHaveText(['You', 'Training', 'App']);
      const main = page.getByRole('main');
      await expect(main.getByRole('link')).toHaveCount(rows.length); // the flag example stays hidden
      for (const [name, href] of rows) {
        const link = main.getByRole('link', { name: new RegExp(`^${name}`) });
        await expect(link).toHaveAttribute('href', href);
        expect((await box(link)).height).toBeGreaterThanOrEqual(48);
      }
    });

    test('About has Back to More and the credits', async ({ page }) => {
      await more(page, /^About/);
      await expect(page).toHaveURL(/#\/more\/about$/);
      await expect(page.getByRole('region', { name: 'Credits' })).toBeVisible();
      await expect(page.getByText('Inspired by')).toBeVisible(); // the credit and its link live here
      await expect(nav(page).getByRole('link', { name: 'More', exact: true })).toHaveAttribute('aria-current', 'page');
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await expect(page).toHaveURL(/#\/more$/);
    });

    test('About shows the health and safety text', async ({ page }) => {
      await more(page, /^About/);
      const text = page.getByRole('region', { name: 'Health and safety' });
      await expect(text).toBeVisible();
      await expect(text).toContainText('Not medical or professional advice');
      await expect(text).toContainText('Talk to a doctor first');
      await expect(text).toContainText('at your own risk');
    });

    test('About checks for updates against the GitHub releases (mocked), and says when it cannot', async ({ page }) => {
      const requests: string[] = [];
      let mode: 'newer' | 'same' | 'down' = 'newer';
      await page.route('https://api.github.com/repos/Mardzy/tallylift/releases**', route => {
        requests.push(route.request().url());
        if (mode === 'down') return route.abort('internetdisconnected');
        const tag = mode === 'newer' ? 'v99.0.0' : `v${APP_VERSION}`;
        return route.fulfill({
          json: [{ tag_name: tag, html_url: `https://github.com/Mardzy/tallylift/releases/tag/${tag}`, draft: false }],
        });
      });
      await more(page, /^About/);
      expect(requests).toHaveLength(0); // nothing is sent until the row is tapped
      const row = page.getByRole('button', { name: /Check for updates/ });
      await row.click();
      await expect(page.getByText('Version 99.0.0 is available')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Open release page' })).toHaveAttribute(
        'href',
        'https://github.com/Mardzy/tallylift/releases/tag/v99.0.0',
      );
      expect(requests).toEqual(['https://api.github.com/repos/Mardzy/tallylift/releases?per_page=20']);
      mode = 'same';
      await row.click();
      await expect(page.getByText(`You have the latest version (${APP_VERSION})`)).toBeVisible();
      mode = 'down';
      await row.click();
      await expect(page.getByText(/Couldn't reach GitHub/)).toBeVisible();
      clearErrors(); // the aborted request is logged by the browser, on purpose
    });

    test("deep links to More's screens still work and keep More active", async ({ page }) => {
      for (const [path, text] of [
        ['splits', 'Splits'],
        ['exercises', 'Exercises'],
        ['profile', 'Profile'],
        ['more/settings', 'Settings'],
        ['profile/quick-add', 'Quick add'],
      ]) {
        await page.goto(`/#/${path}`);
        await expect(page.locator('header')).toContainText(text!);
        await expect(nav(page).getByRole('link', { name: 'More', exact: true })).toHaveAttribute(
          'aria-current',
          'page',
        );
      }
    });

    test('left-handed mirrors the bar to put More at the bottom left; works in dark mode', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.evaluate(() =>
        localStorage.setItem('tallylift.settings', JSON.stringify({ theme: 'dark', leftHanded: true })),
      );
      await page.reload();
      const moreTab = nav(page).getByRole('link', { name: 'More', exact: true });
      await expect.poll(async () => (await moreTab.boundingBox())?.x ?? Infinity).toBeLessThan(130);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await more(page, /^Settings/);
      await expect(page.getByRole('region', { name: 'Data' })).toBeVisible();
    });
  });

  test.describe('navigation by width', () => {
    const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
    const MORE_ITEMS = ['Profile', 'Quick add', 'Splits', 'Exercises', 'Settings', 'GitHub sync', 'AI coach', 'About'];
    const destinations = [
      ['Train', /#\/today$/],
      ['Results', /#\/history$/],
    ] as const;

    test('360 x 740: a bottom bar with three tabs', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await expect(nav(page).getByRole('link')).toHaveText(['Train', 'Results', 'More']);
      const b = await box(nav(page));
      expect(b.y + b.height).toBeCloseTo(740, 0); // along the bottom
      expect(b.width).toBe(360);
    });

    test('820 x 1180: a rail on the left with the same three, content centred at most 720 px wide', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 820, height: 1180 });
      await expect(nav(page).getByRole('link')).toHaveText(['Train', 'Results', 'More']);
      const b = await box(nav(page));
      expect(b.x).toBe(0);
      expect(b.width).toBeLessThan(120);
      expect(b.height).toBeGreaterThan(1000); // down the side
      await page.goto('/#/more');
      const main = await box(page.getByRole('main'));
      expect(main.width).toBeLessThanOrEqual(720);
    });

    test('phone landscape: the rail is fixed at the top while the content scrolls, beside the content (#589)', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 844, height: 390 });
      await expect(nav(page).getByRole('link')).toHaveText(['Train', 'Results', 'More']);
      // The rail's own layout, retried until the resize has switched layouts: the bottom bar is fixed too, but is not 390 tall.
      await expect.poll(async () => (await box(nav(page))).height, 'rail height').toBeCloseTo(390, 0);
      await expect(nav(page)).toHaveCSS('position', 'fixed'); // not sticky: it cannot slide
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const rail = await box(nav(page));
      expect(rail.y).toBe(0);
      expect(rail.height).toBeCloseTo(390, 0);
      const main = await box(page.getByRole('main'));
      expect(main.x).toBeGreaterThanOrEqual(rail.x + rail.width); // the content starts beside the rail, not under it
    });

    test('820 x 1180: the content column stays centred beside the rail, and mirrors left-handed (#589)', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 820, height: 1180 });
      await page.goto('/#/more');
      const rail = await box(nav(page));
      let main = await box(page.getByRole('main'));
      expect(main.x).toBeGreaterThanOrEqual(rail.x + rail.width);
      expect(Math.abs(main.x - (rail.x + rail.width) - (820 - main.x - main.width))).toBeLessThanOrEqual(1); // equal gaps
      await page.evaluate(() => localStorage.setItem('tallylift.settings', JSON.stringify({ leftHanded: true })));
      await page.reload();
      await expect.poll(async () => (await box(nav(page))).x).toBeCloseTo(820 - rail.width, 0);
      main = await box(page.getByRole('main'));
      expect(main.x + main.width).toBeLessThanOrEqual(820 - rail.width);
      expect(Math.abs(main.x - (820 - rail.width - main.x - main.width))).toBeLessThanOrEqual(1);
    });

    test('1280 x 800: a sidebar with Train, Results and every More item, and no More item', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(nav(page).getByRole('link')).toHaveText(['Train', 'Results', ...MORE_ITEMS]);
      await expect(nav(page).getByRole('link', { name: 'More', exact: true })).toHaveCount(0);
      await expect(nav(page).getByRole('list', { name: /^(You|Training|App)$/ })).toHaveCount(3); // labelled lists, not headings: the page's h1 comes first
      await expect(nav(page).getByRole('heading')).toHaveCount(0);
      expect((await box(nav(page))).x).toBe(0);
    });

    for (const width of [1024, 1280]) {
      test(`${width} px: sidebar links keep 12 px of inline padding, even when Fluent's padding reset comes last`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        const link = nav(page).getByRole('link', { name: 'Train' });
        await expect(link).toBeVisible();
        // Worst case for stylesheet order: move the rule that resets the link's padding to the end of its sheet.
        const moved = await link.evaluate(el => {
          let count = 0;
          for (const sheet of Array.from(document.styleSheets)) {
            const rules = Array.from(sheet.cssRules);
            rules.forEach((rule, index) => {
              if (!(rule instanceof CSSStyleRule) || !/^\.[\w-]+$/.test(rule.selectorText)) return;
              if (rule.style.getPropertyValue('padding') !== '0px' || !el.matches(rule.selectorText)) return;
              const text = rule.cssText;
              sheet.deleteRule(index - count);
              sheet.insertRule(text, sheet.cssRules.length);
              count += 1;
            });
          }
          return count;
        });
        expect(moved).toBeGreaterThan(0);
        const padding = await link.evaluate(el => {
          const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(el);
          return { start: paddingInlineStart, end: paddingInlineEnd };
        });
        expect(padding).toEqual({ start: '12px', end: '12px' });
      });
    }

    for (const [size, viewport] of [
      ['bar', { width: 360, height: 740 }],
      ['rail', { width: 820, height: 1180 }],
      ['sidebar', { width: 1280, height: 800 }],
    ] as const) {
      test(`each ${size} item navigates to its route and is marked current`, async ({ page }) => {
        await page.setViewportSize(viewport);
        for (const [name, url] of [...destinations].reverse()) {
          await nav(page)
            .getByRole('link', { name: new RegExp(`^${name}`) })
            .click();
          await expect(page).toHaveURL(url);
          await expect(nav(page).locator('[aria-current=page]')).toHaveText(name);
        }
        if (size === 'sidebar') {
          for (const name of MORE_ITEMS) {
            await nav(page)
              .getByRole('link', { name: new RegExp(`^${name}`) })
              .click();
            await expect(nav(page).locator('[aria-current=page]')).toHaveText(name);
          }
        } else {
          await nav(page).getByRole('link', { name: 'More', exact: true }).click();
          await expect(page).toHaveURL(/#\/more$/);
          await expect(nav(page).locator('[aria-current=page]')).toHaveText('More');
        }
      });
    }

    test('#/more lands on #/profile at 1280 x 800 and leaves no history entry; at 360 x 740 it shows the More screen', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/more');
      await expect(page.getByRole('main').getByRole('link')).toHaveCount(MORE_ITEMS.length);
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(page).toHaveURL(/#\/profile$/); // widening the window replaces the address
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/history');
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/#/more');
      await expect(page).toHaveURL(/#\/profile$/);
      await page.goBack();
      await expect(page).toHaveURL(/#\/history$/);
    });
  });

  test.describe('Back goes up', () => {
    const back = (page: Page) => page.getByRole('link', { name: 'Back', exact: true });

    test("360 x 740: from a session's edit screen three Backs visit the session, Splits and More", async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/splits/Pull%20A/edit');
      for (const url of [/#\/splits\/Pull%20A$/, /#\/splits$/, /#\/more$/]) {
        await back(page).click();
        await expect(page).toHaveURL(url);
      }
      await expect(back(page)).toHaveCount(0); // More is a destination
    });

    test('1280 x 800: the same chain stops at Splits, a sidebar item with no Back', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/#/splits/Pull%20A/edit');
      for (const url of [/#\/splits\/Pull%20A$/, /#\/splits$/]) {
        await back(page).click();
        await expect(page).toHaveURL(url);
      }
      await expect(back(page)).toHaveCount(0);
    });

    test("Back never uses the browser's history: a deep link opened fresh still goes up", async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/more/settings');
      await page.reload();
      await back(page).click();
      await expect(page).toHaveURL(/#\/more$/);
    });

    test('Train, Results and More have no Back', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      for (const tab of ['today', 'history', 'more']) {
        await page.goto(`/#/${tab}`);
        await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
        await expect(back(page), tab).toHaveCount(0);
      }
    });

    test('a taller bottom bar (larger system font) still leaves the end of every screen clear of it (#590 #605)', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await page.addStyleTag({ content: 'nav[aria-label="Main"] { min-height: 96px !important; }' });
      const nav = page.getByRole('navigation', { name: 'Main' });
      // Each screen's last content: waited for, so the measurement never runs on a screen that has not rendered.
      const screens: [string, Locator][] = [
        ['#/today', page.getByRole('heading', { name: 'Rules' })],
        ['#/more', page.getByRole('main').getByRole('link', { name: 'About' })],
        ['#/exercises', page.getByRole('main').getByRole('link').last()], // the list's last row, not only the heading
      ];
      for (const [route, ready] of screens) {
        await page.evaluate(h => (location.hash = h), route);
        await expect(ready.first(), route).toBeVisible();
        const bar = await box(nav);
        expect(bar.height, route).toBeGreaterThanOrEqual(96);
        // Scrolled to the end again on every try, in case the page still grows. A positive number is the overlap in px.
        // The page height must also be the same on two tries in a row, so a list still rendering is never measured.
        let before = -1;
        await expect
          .poll(async () => {
            const height = await page.evaluate(() => {
              window.scrollTo(0, document.body.scrollHeight);
              return document.body.scrollHeight;
            });
            const steady = height === before;
            before = height;
            const overlap = await page.getByRole('main').evaluate((main, barTop) => {
              let last = 0;
              main.querySelectorAll('*').forEach(e => (last = Math.max(last, e.getBoundingClientRect().bottom)));
              return last > 0 ? last - barTop : Infinity;
            }, bar.y);
            return steady ? overlap : Infinity;
          }, route)
          .toBeLessThanOrEqual(0);
      }
    });

    test('opening another exercise brings its card above a taller bottom bar (#590)', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await page.addStyleTag({ content: 'nav[aria-label="Main"] { min-height: 96px !important; }' });
      await openEx(page, 2);
      await expect(heading(page)).toContainText('Cable Curl');
      const card = heading(page).locator('xpath=ancestor::*[@aria-current="step"]');
      const bar = await box(page.getByRole('navigation', { name: 'Main' }));
      const action = card.getByRole('button', { name: /^(Log set|Reopen)/ }).last(); // the buttons #590 found under the bar
      await expect(action).toBeVisible();
      await expect
        .poll(async () => {
          const found = await action.boundingBox();
          return found ? found.y + found.height : Infinity;
        })
        .toBeLessThanOrEqual(bar.y);
    });

    test('AI coach has the shell Back to More on a phone and none at 1280 x 800; its About still goes up to it', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/more/coach');
      await expect(page.getByRole('link', { name: /^Back to/ })).toHaveCount(0); // no page-drawn link beside the shell's
      await back(page).click();
      await expect(page).toHaveURL(/#\/more$/);
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/#/more/coach');
      await expect(back(page)).toHaveCount(0);
      await page.goto('/#/more/coach/about');
      await back(page).click();
      await expect(page).toHaveURL(/#\/more\/coach$/);
    });

    test('Settings has Back to More, and developer settings Back to Settings', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/more/settings/developer');
      await back(page).click();
      await expect(page).toHaveURL(/#\/more\/settings$/);
      await back(page).click();
      await expect(page).toHaveURL(/#\/more$/);
    });
  });

  test.describe('left-handed navigation', () => {
    const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
    const leftHanded = async (page: Page) => {
      await page.evaluate(() => localStorage.setItem('tallylift.settings', JSON.stringify({ leftHanded: true })));
      await page.reload();
    };
    /** Polled after the reload: the class that mirrors the layout lands a frame after the nav is first visible. */
    const rightEdge = async (page: Page) => {
      const b = await box(nav(page));
      return b.x + b.width;
    };
    const x = async (page: Page, name: string) =>
      (await box(nav(page).getByRole('link', { name: new RegExp(`^${name}`) }))).x;

    test("the bar's order is mirrored", async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      expect(await x(page, 'Train')).toBeLessThan(await x(page, 'More'));
      await leftHanded(page);
      await expect.poll(async () => (await x(page, 'Train')) > (await x(page, 'More'))).toBe(true);
    });

    test('the rail is on the right', async ({ page }) => {
      await page.setViewportSize({ width: 820, height: 1180 });
      await expect.poll(async () => (await box(nav(page))).x).toBe(0);
      await leftHanded(page);
      await expect.poll(() => rightEdge(page)).toBeCloseTo(820, 0);
    });

    test('the sidebar is on the right', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect.poll(async () => (await box(nav(page))).x).toBe(0);
      await leftHanded(page);
      await expect.poll(() => rightEdge(page)).toBeCloseTo(1280, 0);
    });
  });

  test.describe('Add buttons are icons beside the intro text', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
    });
    const check = async (page: Page, name: string, side: 'right' | 'left') => {
      const add = page.getByRole('link', { name: new RegExp(`^${name}`) });
      const b = await box(add);
      expect(b.width).toBeGreaterThanOrEqual(48);
      expect(b.height).toBeGreaterThanOrEqual(48);
      // An icon, no words, and no href for the accessibility tree to read as the node's text (issue 606).
      await expect(add).toHaveText('');
      await expect(add).not.toHaveAttribute('href', /.*/);
      // At the end of the title bar, next to the AI coach button, which takes the outermost place.
      const ai = await box(page.getByRole('button', { name: 'AI coach' }));
      const gap = side === 'right' ? ai.x - (b.x + b.width) : b.x - (ai.x + ai.width);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThanOrEqual(8);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    };
    for (const [mode, side] of [
      ['light', 'right'],
      ['dark', 'right'],
      ['left-handed', 'left'],
    ] as const) {
      test(`exercises, splits and session (${mode})`, async ({ page }) => {
        if (mode !== 'light') {
          await page.goto('/#/profile/settings');
          await page
            .getByText(mode === 'dark' ? 'Dark' : /Left-handed/, mode === 'dark' ? { exact: true } : {})
            .first()
            .click();
        }
        await page.goto('/#/exercises');
        await check(page, 'Add exercise', side);
        await page.goto('/#/splits');
        await check(page, 'Add session', side);
        await page.getByRole('link', { name: /^Pull A/ }).click();
        await check(page, 'Add exercise', side);
      });
    }
  });

  test.describe('feature flags', () => {
    const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
    test('a flagged route and its More row stay hidden until the flag is turned on in Settings > Feature flags', async ({
      page,
    }) => {
      await page.goto('/#/more/flag-example');
      await expect(page.locator('header')).not.toContainText('Flag example'); // off by default: the link falls through
      await nav(page).getByRole('link', { name: 'More', exact: true }).click();
      await expect(page.getByRole('main').getByRole('link', { name: /^Flag example/ })).toHaveCount(0);

      await page.goto('/#/more/settings/developer');
      await expect(page.locator('header')).toContainText('Feature flags');
      await page.getByRole('switch', { name: 'flagExample' }).click();
      await more(page, /^Flag example/);
      await expect(page.getByText('This screen is behind the flagExample feature flag')).toBeVisible();

      await page.reload(); // the choice is kept on the device
      await expect(page.getByText('This screen is behind the flagExample feature flag')).toBeVisible();
      await page.goto('/#/more/settings/developer');
      await page.getByRole('button', { name: 'Reset all to defaults' }).click();
      await page.goto('/#/more/flag-example');
      await expect(page.locator('header')).not.toContainText('Flag example');
    });

    test('e2e can turn a flag on before the app loads', async ({ page }) => {
      await page.addInitScript(() =>
        localStorage.setItem(
          'tallylift.flags',
          JSON.stringify({ state: { overrides: { flagExample: true } }, version: 1 }),
        ),
      );
      await page.reload(); // the init script runs on the next load, so the app starts with the flag on
      await page.goto('/#/more/flag-example');
      await expect(page.locator('header')).toContainText('Flag example');
    });
  });
});

// The unsaved-changes guard's history handling (src/shared/forms/historyGuard.ts) needs a real browser history,
// which jsdom doesn't have. This runs that very file on a bare page served at /guard-harness: real clicks, real Back.
const source = stripTypeScriptTypes(readFileSync('src/shared/forms/historyGuard.ts', 'utf8'));
const harness = `<!doctype html><meta charset="utf-8"><title>guard</title>
<a href="#/today">today</a> <a href="#/profile">profile</a> <a href="#/edit">edit</a> <a href="#/history">history</a>
<script type="module">
${source}
const moves = [];
window.moves = moves;
window.block = () => { window.release = blockNavigation(move => moves.push(move)); };
window.api = { blockNavigation, navigateUnguarded, trackHistory };
trackHistory();
</script>`;

const hash = (page: Page) => page.evaluate(() => location.hash);
const moves = (page: Page) => page.evaluate(() => (window as unknown as { moves: unknown[] }).moves.length);

async function open(page: Page, start: string) {
  await page.route('**/guard-harness', route => route.fulfill({ contentType: 'text/html', body: harness }));
  await page.goto(`/guard-harness#/${start}`);
}

// A click returns before its hashchange arrives, so let that event pass before the form turns dirty.
const guard = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(done => setTimeout(done, 50));
    (window as unknown as { block: () => void }).block();
  });
// What Discard does: make the move, and the form (with its guard) goes away once the route changes.
const proceed = (page: Page) =>
  page
    .evaluate(() => {
      const w = window as unknown as { moves: { proceed: () => void }[]; release: () => void };
      w.moves.at(-1)!.proceed();
      setTimeout(() => {
        w.release();
        (window as unknown as { released: boolean }).released = true;
      }, 100);
    })
    .then(() => page.waitForFunction(() => (window as unknown as { released?: boolean }).released));

test.describe('Back in the title bar', { tag: '@shell' }, () => {
  test('the title bar Back steps back, so the system Back never reopens the screen that was left (#937)', async ({
    page,
  }) => {
    const nav = page.getByRole('navigation', { name: 'Main' });
    await nav.getByRole('link', { name: 'More', exact: true }).click();
    await page
      .getByRole('main')
      .getByRole('link', { name: /^About/ })
      .click();
    await page.getByRole('link', { name: 'Back' }).click();
    await expect(page).toHaveURL(/#\/more$/);
    await page.goBack();
    await expect(page).toHaveURL(/#\/today$/);
  });

  test('with the AI coach panel open, the title bar Back still leaves the screen (#937)', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'More', exact: true }).click();
    await page
      .getByRole('main')
      .getByRole('link', { name: /^About/ })
      .click();
    await page.getByRole('button', { name: 'AI coach' }).click();
    await page.getByRole('main').getByRole('link', { name: 'Back' }).click();
    await expect(page).toHaveURL(/#\/more$/);
  });

  test('after a deep link, the title bar Back still goes to the parent (#937)', async ({ page }) => {
    await page.goto('/#/more/about');
    await page.reload();
    await page.getByRole('link', { name: 'Back' }).click();
    await expect(page).toHaveURL(/#\/more$/);
  });
});

test.describe('Dirty-state guard in a real browser', { tag: '@shell' }, () => {
  test('a link away is undone, and Back after staying takes one press', async ({ page }) => {
    await open(page, 'today');
    await page.getByRole('link', { name: 'edit' }).click();
    await guard(page);
    await page.getByRole('link', { name: 'history' }).click();
    await expect.poll(() => moves(page)).toBe(1);
    await expect.poll(() => hash(page)).toBe('#/edit');
    await page.goBack();
    await expect.poll(() => moves(page)).toBe(2); // Back is guarded too
    await expect.poll(() => hash(page)).toBe('#/edit');
    // Staying left no extra entry behind: with the form clean, one Back reaches the page before it.
    await page.evaluate(() => (window as unknown as { release: () => void }).release());
    await page.goBack();
    await expect.poll(() => hash(page)).toBe('#/today');
  });

  test('discarding after a link goes there, and Back then walks the real entries one by one', async ({ page }) => {
    await open(page, 'today');
    await page.getByRole('link', { name: 'edit' }).click();
    await guard(page);
    await page.getByRole('link', { name: 'history' }).click();
    await expect.poll(() => moves(page)).toBe(1);
    await proceed(page);
    await expect.poll(() => hash(page)).toBe('#/history');
    await page.goBack();
    await expect.poll(() => hash(page)).toBe('#/edit');
    await page.goBack();
    await expect.poll(() => hash(page)).toBe('#/today');
  });

  test('Back from a changed form is undone without losing the entry it came from', async ({ page }) => {
    await open(page, 'today');
    await page.getByRole('link', { name: 'profile' }).click();
    await page.getByRole('link', { name: 'edit' }).click();
    await guard(page);
    await page.goBack();
    await expect.poll(() => moves(page)).toBe(1);
    await expect.poll(() => hash(page)).toBe('#/edit');
    await proceed(page);
    await expect.poll(() => hash(page)).toBe('#/profile');
    await page.goBack();
    await expect.poll(() => hash(page)).toBe('#/today');
    await page.goForward();
    await expect.poll(() => hash(page)).toBe('#/profile');
  });

  test('leaving after a save needs no question, and the next form is guarded again', async ({ page }) => {
    await open(page, 'today');
    await page.getByRole('link', { name: 'edit' }).click();
    await guard(page);
    await page.evaluate(() =>
      (window as unknown as { api: { navigateUnguarded: (h: string) => void } }).api.navigateUnguarded('#/profile'),
    );
    await expect.poll(() => hash(page)).toBe('#/profile');
    expect(await moves(page)).toBe(0);
    await page.getByRole('link', { name: 'history' }).click();
    await expect.poll(() => moves(page)).toBe(1);
    await expect.poll(() => hash(page)).toBe('#/profile');
  });
  test('a crash while a screen renders shows what happened, with Reload, Copy diagnostics and Report a problem', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.setViewportSize({ width: 360, height: 740 });
    await forceCrash(page);
    await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible(); // only the screen is replaced
    for (const name of ['Reload', 'Copy diagnostics']) {
      expect((await box(page.getByRole('button', { name }))).height).toBeGreaterThanOrEqual(48);
    }
    const report = page.getByRole('link', { name: 'Report a problem' });
    expect((await box(report)).height).toBeGreaterThanOrEqual(48);
    await expect(report).toHaveAttribute('href', 'https://github.com/Mardzy/tallylift/issues/new');
    const diagnostics = page.getByLabel('Diagnostics');
    await expect(diagnostics).toContainText('App version:');
    await expect(diagnostics).toContainText('Route: #/exercises');
    await expect(diagnostics).toContainText('Forced by the test');
    await page.getByRole('button', { name: 'Copy diagnostics' }).click();
    await expect(page.getByText('Diagnostics copied')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Route: #/exercises');
    clearErrors(); // React logged the error the screen caught, on purpose
  });

  test('Details opens a peek over Train (no route); Edit from it keeps Train highlighted; the library is More (#601, #739)', async ({
    page,
  }) => {
    const nav = page.getByRole('navigation', { name: 'Main' });
    await page.getByRole('button', { name: /^Details/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page).toHaveURL(/#\/today$/);
    await page.getByRole('link', { name: 'Edit exercise' }).click();
    await expect(page).toHaveURL(/#\/exercises\/.+\/edit$/);
    await expect(nav.getByRole('link', { name: 'Train' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'More' })).not.toHaveAttribute('aria-current', 'page');
    await page.goto('/#/exercises');
    await page.getByLabel('Search exercises').fill('Cable Curl');
    await page
      .getByRole('link', { name: /^Cable Curl/ })
      .first()
      .click();
    await expect(nav.getByRole('link', { name: 'More' })).toHaveAttribute('aria-current', 'page');
  });

  test.describe('long unbroken text wraps and never scrolls a screen sideways (#823)', () => {
    const readFolder = (dir: string, root = dir): Record<string, string> =>
      Object.assign(
        {},
        ...readdirSync(dir).map(name => {
          const path = join(dir, name);
          return statSync(path).isDirectory()
            ? readFolder(path, root)
            : { [path.slice(root.length + 1)]: readFileSync(path, 'utf8') };
        }),
      );
    const LONG_NAME = 'Superlongexercisenamewithoutanyspaces123456';
    const LONG_SESSION = 'P'.repeat(50);
    const LONG_URL =
      'https://www.example.com/training/very/long/path/to/some/form/video/that/never/ends?utm_source=newsletter&id=1234567890';
    const COACH_JSON =
      '{ "schema": 1, "units": "kg", "language": "en", "default_athlete": "sam", "athletes": { "sam": { "name": "Sam" } } }\n';
    /** The sample data with its first exercise and session renamed to unbroken text, and a long link as the plan's description. */
    const seeded = () => {
      const files: Record<string, string> = { '.coach.json': COACH_JSON, ...readFolder('sample-data') };
      for (const [path, text] of Object.entries(files)) {
        files[path] = text.replaceAll('Underhand Lat Pulldown', LONG_NAME).replaceAll('Pull A', LONG_SESSION);
      }
      const program = 'athletes/sam/program.md';
      expect(files[program]).toContain(LONG_SESSION); // the rename reached the plan, or this test proves nothing
      files[program] = files[program]!.replace('A small demo split with fake data.', `${LONG_URL} ${'d'.repeat(200)}`);
      return files;
    };
    const screens = [
      'today',
      'results',
      'results/2026-12-08',
      'history/2026-12-08',
      'exercises',
      'splits',
      `splits/${LONG_SESSION}`,
      'more',
    ];
    for (const width of [390, 320]) {
      test(`no screen is wider than a ${width} px phone`, async ({ page }) => {
        await page.addInitScript(
          ({ demo, ack }) => {
            localStorage.setItem('tallylift.disclaimer', ack);
            localStorage.setItem('tallylift.dataDir', '(browser demo, in memory)');
            localStorage.setItem('tallylift.demoFiles', JSON.stringify(demo));
          },
          {
            demo: seeded(),
            ack: JSON.stringify({ version: DISCLAIMER_VERSION, at: '2026-12-01T00:00:00.000Z' }),
          },
        );
        await page.setViewportSize({ width, height: 844 });
        for (const screen of screens) {
          await page.goto(`/#/${screen}`);
          await page.reload();
          await expect(page.locator('h1').first()).toBeVisible();
          await page.waitForTimeout(300); // rows load after the title bar
          const wide = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          expect(await wide(), screen).toBeLessThanOrEqual(0);
        }
      });
    }
    test('a long title takes the whole bar on a narrow phone, and no word breaks at large text (#925)', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto('/#/exercises/Underhand%20Lat%20Pulldown');
      const title = page.getByRole('heading', { level: 1, name: 'Underhand Lat Pulldown' });
      await expect(title).toBeVisible();
      expect((await title.boundingBox())!.width).toBeGreaterThan(290);
      await page.goto('/#/exercises/V-Bar%20Pressdown');
      const word = page.getByRole('heading', { level: 1, name: 'V-Bar Pressdown' });
      await expect(word).toBeVisible();
      expect((await word.boundingBox())!.width).toBeGreaterThan(290);
      await page.goto('/#/exercises');
      const short = page.getByRole('heading', { level: 1, name: 'Exercises' });
      await short.evaluate(el => ((el as HTMLElement).style.cssText = 'font-size: 56px; line-height: 64px'));
      expect((await short.boundingBox())!.height).toBe(64);
    });

    test('a long exercise name, link and a long session name wrap in the exercise form, the session and the rotation select', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 844 });
      await page.goto('/#/exercises/new');
      await page.getByLabel(/^Name/).fill(LONG_NAME);
      await page.getByLabel('Form cues').fill(LONG_URL);
      await page.getByLabel('Description').fill(LONG_URL);
      await page.getByRole('button', { name: 'Add exercise' }).click();
      await expect(page.locator('h1').first()).toContainText(LONG_NAME);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      await page.goto('/#/splits/new');
      await page.getByLabel('Name', { exact: true }).fill(LONG_SESSION);
      await page.getByLabel('Description').fill(`${LONG_URL} ${'y'.repeat(200)}`);
      await page.getByRole('button', { name: 'Add session' }).click();
      await expect(page.locator('h1').first()).toContainText(LONG_SESSION);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      await page.goto('/#/oneoff'); // the copy-a-session select lists the long name
      await expect(page.getByLabel('Copy a session')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });
  });
});
