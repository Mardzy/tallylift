// Visual regression: one screenshot per screen, in light and in dark + left-handed, at every size in sizes.ts.
// Phone portrait takes every screen and state; the other sizes take the key screens (tagged @key, picked by the
// project's grep in playwright.config.ts), which between them use every layout and sheet style.
// Baselines live in e2e/visual/__screenshots__/<size>/ and are made on Linux in the Playwright Docker image
// (the "update screenshots" workflow), never on a Mac: font rendering differs between systems.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { heading, startSample } from "../helpers";

const MODES = {
  light: {},
  "dark-left": { theme: "dark", leftHanded: true },
} as const;

/** Frozen clock on the sample data's planned day, so "today" never moves. */
const NOW = new Date("2026-12-11T09:00:00");

/**
 * `full`: capture the whole scrolled page, not just the first screen. `part`: capture only this element.
 * `key`: also capture it at every other size, not just phone portrait.
 */
type Shot = { name: string; tag: string; open: (page: Page) => Promise<void>; full?: boolean; part?: (page: Page) => Locator; key?: true };

/** Tags for a test: its silo, plus @key when every size takes it. */
const tags = (tag: string, key?: true) => (key ? [tag, "@key"] : [tag]);

/**
 * Open a screen at its top. A hash change keeps the window's scroll from the screen before (Today, scrolled by the
 * clicks that start the sample on a short window, as in phone landscape), which made screenshots differ between runs.
 */
const goto = async (page: Page, hash: string) => {
  await page.goto(`/#/${hash}`);
  await toTop(page);
  opened.add(page);
};
/** Pages whose screen was opened at its top by `goto`. Other shots scroll on purpose (e.g. Train, after its clicks). */
const opened = new WeakSet<Page>();

/**
 * Put the window at the top and prove it. A focused element left from the clicks that start the sample (or a focus
 * change after a route change) can scroll the page after `scrollTo(0, 0)`, and an offset survives growing the window:
 * the shell's bottom padding keeps a grown page 64px taller than the window. That shifted whole shots on slow runs.
 */
const toTop = async (page: Page) => {
  await page.evaluate(async () => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo(0, 0);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    window.scrollTo(0, 0);
  });
  await expect.poll(() => page.evaluate(() => window.scrollY), { message: "the page is scrolled before the screenshot" }).toBe(0);
};
const go = (hash: string) => (page: Page) => goto(page, hash);
const more = async (page: Page) => {
  await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "More" }).click();
  await expect(page.getByRole("dialog", { name: "More" })).toBeVisible();
};

const SHOTS: Shot[] = [
  // Silo 3: Train
  { name: "train-planned", key: true, tag: "@train", open: go("today"), full: true },
  {
    name: "train-set-logged", tag: "@train", full: true,
    open: async (page) => {
      await page.getByRole("button", { name: "Log set 1" }).click();
      await expect(page.getByText(/Saved set 1/)).toBeVisible();
      await page.getByText(/Saved set 1/).waitFor({ state: "detached" });
    },
  },
  {
    name: "train-complete", key: true, tag: "@train", full: true,
    open: async (page) => {
      await page.getByRole("button", { name: "Mark exercise done" }).click();
      await page.locator("ol[aria-label=Exercises] > li").nth(1).getByRole("button").first().click();
      await page.getByRole("button", { name: "Mark exercise done" }).click();
      await expect(page.getByText("Session complete")).toBeVisible();
    },
  },
  { name: "quick-add", tag: "@train", open: go("profile/quick-add") },
  {
    // The planned day is gone and the last one is finished: Train offers the next session and writes nothing yet.
    name: "train-up-next", tag: "@train",
    open: async (page) => {
      await page.evaluate(async () => {
        // The demo only stores its files after a first write; until then they are the bundled sample.
        const sample = "/src/data/sample.ts";
        const stored = localStorage.getItem("tallylift.demoFiles");
        const files = stored ? (JSON.parse(stored) as Record<string, string>) : { ...((await import(/* @vite-ignore */ sample)) as { sampleFiles: Record<string, string> }).sampleFiles };
        for (const k of Object.keys(files)) if (k.endsWith("/log/2026-12-11.md")) delete files[k];
        localStorage.setItem("tallylift.demoFiles", JSON.stringify(files));
        localStorage.removeItem("tallylift.date");
      });
      await goto(page, "today");
      await page.reload();
      await expect(page.getByRole("heading", { name: /^Up next: / })).toBeVisible();
    },
  },

  // Silo 4: Results
  { name: "results", key: true, tag: "@results", open: go("history") },
  { name: "results-past-day", key: true, tag: "@results", open: go("history/2026-12-08"), full: true },
  { name: "results-review", key: true, tag: "@results", open: go("history/review/2026-W50"), full: true },
  // Silo 5: library, splits, first run
  { name: "exercises", key: true, tag: "@library", open: go("exercises") },
  {
    name: "exercises-filter-sheet", key: true, tag: "@library",
    open: async (page) => {
      await goto(page, "exercises");
      await page.getByRole("button", { name: "Equipment" }).click();
      await expect(page.getByRole("dialog", { name: "Equipment filter" })).toBeVisible();
    },
  },
  {
    name: "exercise-detail", key: true, tag: "@library", full: true,
    open: go("exercises/" + encodeURIComponent("Underhand Lat Pulldown")),
  },
  { name: "exercise-form", key: true, tag: "@library", open: go("exercises/new"), full: true },
  { name: "splits", key: true, tag: "@splits", open: go("splits"), full: true },
  { name: "split-session", key: true, tag: "@splits", open: go("splits/" + encodeURIComponent("Pull A")), full: true },
  { name: "split-form", key: true, tag: "@splits", open: go("splits/~edit"), full: true },
  { name: "session-form", tag: "@splits", open: go("splits/new"), full: true },
  { name: "slot-form", tag: "@splits", open: go("splits/" + encodeURIComponent("Pull A") + "/slot/0-0"), full: true },
  {
    name: "new-split", tag: "@splits", full: true,
    open: async (page) => {
      await goto(page, "splits");
      await page.getByRole("button", { name: /Start a new split/ }).first().click();
      await expect(page.getByRole("link", { name: "View popular workout splits" })).toBeVisible();
    },
  },
  { name: "popular-splits", tag: "@splits", open: go("splits/~popular"), full: true },
  { name: "wizard", key: true, tag: "@first-run", open: go("build"), full: true },
  {
    name: "wizard-sessions", tag: "@first-run",
    open: async (page) => {
      await goto(page, "build");
      await page.getByRole("radio", { name: /not sure yet/ }).click();
      await expect(page.locator("header")).toContainText("Step 2 of 3");
    },
  },
  {
    name: "wizard-check", tag: "@first-run", full: true,
    open: async (page) => {
      await goto(page, "build");
      await page.getByRole("radio", { name: /not sure yet/ }).click();
      await page.getByRole("button", { name: "Next" }).click();
      await expect(page.locator("header")).toContainText("Step 3 of 3");
    },
  },
  // Silo 6: profile and settings
  { name: "profile", key: true, tag: "@profile", open: go("profile"), full: true },
  { name: "profile-edit", tag: "@profile", open: go("profile/edit"), full: true },
  { name: "settings", key: true, tag: "@profile", open: go("profile/settings"), full: true },
  // Silo 7: shell
  { name: "bar", tag: "@shell", open: go("today"), part: (page) => page.getByRole("navigation", { name: "Main" }) },
  { name: "bar-more-active", tag: "@shell", open: go("splits"), part: (page) => page.getByRole("navigation", { name: "Main" }) },
  { name: "menu-open", key: true, tag: "@shell", open: async (page) => { await goto(page, "today"); await more(page); } },
  { name: "about", key: true, tag: "@shell", open: go("more/about") },
];

for (const [mode, settings] of Object.entries(MODES)) {
  test.describe(mode, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(NOW);
      await page.addInitScript((s) => localStorage.setItem("tallylift.settings", JSON.stringify(s)), settings);
    });

    test(`welcome ${mode}`, { tag: tags("@first-run", true) }, async ({ page }) => {
      await page.goto("/");
      await expect(page.getByRole("button", { name: "Get started" })).toBeVisible();
      await expect(page).toHaveScreenshot(`welcome-${mode}.png`);
    });

    test(`start-choice ${mode}`, { tag: "@first-run" }, async ({ page }) => {
      await page.goto("/");
      await page.getByRole("button", { name: "Get started" }).click();
      await expect(page.getByRole("button", { name: "Build my split" })).toBeVisible();
      await expect(page).toHaveScreenshot(`start-choice-${mode}.png`);
    });

    for (const s of SHOTS) {
      test(`${s.name} ${mode}`, { tag: tags(s.tag, s.key) }, async ({ page }) => {
        await page.goto("/");
        await startSample(page);
        await expect(heading(page)).toContainText("Underhand Lat Pulldown");
        await s.open(page);
        await page.evaluate(() => document.fonts.ready);
        if (opened.has(page)) await toTop(page);
        if (s.full) {
          // Grow the window to the page's height instead of using fullPage, which would paint the
          // fixed bottom bar in the middle of a long page. Measured once: a layout sized to 100vh would keep
          // growing with the window, so don't loop this.
          const viewport = page.viewportSize()!;
          const height = await page.evaluate(() => document.documentElement.scrollHeight);
          await page.setViewportSize({ width: viewport.width, height: Math.max(viewport.height, height) });
        }
        if (opened.has(page)) await toTop(page);
        await expect(s.part ? s.part(page) : page).toHaveScreenshot(`${s.name}-${mode}.png`);
      });
    }
  });
}
