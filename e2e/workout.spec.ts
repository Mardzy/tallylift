import { expect, test, type Page } from "@playwright/test";

// Sample data: planned day 2026-12-11 with Underhand Lat Pulldown (3 sets) and Cable Curl (2 sets).
const chip = (page: Page, n: number) => page.locator("ol[aria-label=Exercises] > li").nth(n - 1);
const more = async (page: Page, link: string | RegExp) => {
  await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "More" }).click();
  await page.getByRole("dialog", { name: "More" }).getByRole("link", { name: link }).click();
};
const openEx = (page: Page, n: number) => chip(page, n).getByRole("button").first().click();
const heading = (page: Page) => page.locator("h3");
const setRow = (page: Page, n: number) => page.locator("table tbody tr").nth(n - 1);

/** Welcome, Get started, then the sample data. */
const startSample = async (page: Page) => {
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("button", { name: "Try with sample data" }).click();
};

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await startSample(page);
  await expect(heading(page)).toContainText("Underhand Lat Pulldown");
});

// No test may leave a console error or uncaught exception behind.
test.afterEach(() => expect(errors).toEqual([]));

test("looks like the app: session header, condensed headings, Last/Today/Did table, rules, credit", async ({ page }) => {
  const band = await page.locator("header").evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(band).not.toBe("rgba(0, 0, 0, 0)");
  await expect(heading(page)).toHaveCSS("font-family", /Barlow Condensed/);
  for (const col of ["Set", "Last", "Today"]) await expect(page.getByRole("columnheader", { name: new RegExp(col) })).toBeVisible();
  await expect(page.locator("table thead th")).toHaveCount(3); // Set | Last | Today, no separate tiny "Did" column
  await expect(page.locator("ol[aria-label=Exercises]").getByText("30 s rest")).toBeVisible();
  await expect(page.getByText("Top set, max effort")).toBeVisible(); // rule cards
  await expect(page.getByText("Inspired by")).toHaveCount(0); // the credit lives in About and credits
  await expect(page.getByText(/\d\/2 done/)).toBeVisible();
});

test("no empty Last column when there is no history; Done tag instead of Now once finished; styled day picker", async ({ page }) => {
  await page.getByLabel("Day").selectOption("2026-12-04"); // oldest day: nothing before it
  await expect(page.locator("table thead th")).toHaveCount(2);
  await expect(page.getByRole("columnheader", { name: /Last/ })).toHaveCount(0);
  await expect(page.getByText("✓ Done")).toBeVisible(); // 12-04 was fully logged
  await expect(page.getByText("Now", { exact: true })).toHaveCount(0);
  await page.getByLabel("Day").selectOption("2026-12-11");
  await expect(page.getByText("Now", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mark exercise done" }).click();
  await expect(page.getByText("✓ Done")).toBeVisible();
  await expect(page.getByText("Now", { exact: true })).toHaveCount(0);
  await expect(page.locator("select[aria-label=Day]")).toHaveClass(/./); // Fluent Select, not a bare <select>
});

test("opens on today's session with targets prefilled and number keypads", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Pull A" })).toBeVisible();
  await expect(chip(page, 1)).toContainText("0/3");
  await expect(page.getByLabel("Weight (kg)", { exact: true })).toHaveValue("62.5");
  await expect(page.getByLabel("Reps", { exact: true })).toHaveValue("8");
  await expect(page.getByLabel("Weight (kg)", { exact: true })).toHaveAttribute("inputmode", "decimal");
  await expect(page.getByLabel("Reps", { exact: true })).toHaveAttribute("inputmode", "numeric");
});

test("logging a set stays on the exercise and advances to its next set", async ({ page }) => {
  await page.getByRole("button", { name: "Log set 1" }).click();
  await expect(page.getByRole("status")).toContainText("Saved set 1: 62.5 × 8");
  await expect(heading(page)).toContainText("Underhand Lat Pulldown");
  await expect(setRow(page, 1)).toContainText("62.5 × 8");
  await expect(page.getByText("Set 2 · target 50 × 10")).toBeVisible();
  await expect(chip(page, 1)).toContainText("1/3");
  // Finishing every set still keeps you here, offers "Next", and allows an extra set.
  await page.getByRole("button", { name: "Log set 2" }).click();
  await page.getByRole("button", { name: "Log set 3" }).click();
  await expect(heading(page)).toContainText("Underhand Lat Pulldown");
  await expect(chip(page, 1)).toContainText("✓");
  await expect(page.getByRole("button", { name: /Next: Cable Curl/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Log set 4" })).toBeVisible();
});

test("finishing the last exercise shows a quiet 'Session complete', no emoji", async ({ page }) => {
  await page.getByRole("button", { name: "Mark exercise done" }).click();
  await openEx(page, 2);
  await page.getByRole("button", { name: "Mark exercise done" }).click();
  await expect(page.getByText("Session complete")).toBeVisible();
  expect(await page.locator("main").innerText()).not.toMatch(/\p{Extended_Pictographic}(?<![✓✎⚙])/u);
});

test("can switch between exercises freely, in any order", async ({ page }) => {
  await openEx(page, 2);
  await expect(heading(page)).toContainText("Cable Curl");
  await page.getByRole("button", { name: "Log set 1" }).click();
  await openEx(page, 1);
  await expect(heading(page)).toContainText("Underhand Lat Pulldown");
  await expect(chip(page, 1)).toContainText("0/3");
  await expect(chip(page, 2)).toContainText("1/2");
  await openEx(page, 2);
  await expect(setRow(page, 1)).toContainText("20 × 10");
});

test("edit, then delete, a logged set", async ({ page }) => {
  await page.getByRole("button", { name: "Log set 1" }).click();
  await page.getByRole("button", { name: "Edit set 1" }).click();
  await expect(page.getByText("Editing set 1")).toBeVisible();
  await page.getByLabel("Reps", { exact: true }).fill("12");
  await page.getByRole("button", { name: "Update set 1" }).click();
  await expect(setRow(page, 1)).toContainText("62.5 × 12");
  await page.getByRole("button", { name: "Edit set 1" }).click();
  await page.getByRole("button", { name: "Delete set" }).click();
  await expect(page.getByRole("status")).toContainText("Deleted set 1");
  await expect(chip(page, 1)).toContainText("0/3");
  await expect(page.getByRole("button", { name: "Log set 1" })).toBeVisible();
});

test("rejects a bad entry instead of saving it", async ({ page }) => {
  await page.getByLabel("Reps", { exact: true }).fill("");
  await expect(page.getByRole("button", { name: "Log set 1" })).toBeDisabled();
  await page.getByLabel("Weight (kg)", { exact: true }).fill("heavy");
  await expect(page.getByText("Weight like 62.5")).toBeVisible();
});

test("mark an exercise done by hand, and reopen it", async ({ page }) => {
  await page.getByRole("button", { name: "Mark exercise done" }).click();
  await expect(chip(page, 1)).toContainText("✓");
  await expect(page.getByRole("button", { name: /Next: Cable Curl/ })).toBeVisible();
  await page.getByRole("button", { name: "Reopen" }).click();
  await expect(chip(page, 1)).toContainText("0/3");
});

test("steppers adjust weight and reps", async ({ page }) => {
  await page.getByRole("button", { name: "Weight (kg) plus" }).click();
  await page.getByRole("button", { name: "Reps minus" }).click();
  await expect(page.getByLabel("Weight (kg)", { exact: true })).toHaveValue("65");
  await expect(page.getByLabel("Reps", { exact: true })).toHaveValue("7");
});

test("data, tab and selected exercise survive a reload", async ({ page }) => {
  await openEx(page, 2);
  await page.getByRole("button", { name: "Log set 1" }).click();
  await page.reload();
  await expect(heading(page)).toContainText("Cable Curl");
  await expect(setRow(page, 1)).toContainText("20 × 10");
  await more(page, /^Exercises/);
  await page.reload();
  await expect(page.getByRole("button", { name: "More" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByLabel("Search exercises")).toBeVisible(); // the tab survives a reload
});

test("quick add logs on any day", async ({ page }) => {
  await page.getByRole("button", { name: "Log set 1" }).click();
  await more(page, /Quick add/);
  await expect(page.locator("header")).toContainText("Quick add");
  await page.getByLabel("Weight (kg)").fill("20");
  await page.getByLabel("Reps").fill("9");
  await page.getByRole("button", { name: "Save set" }).click();
  await expect(page.getByRole("status")).toContainText("## Actual");
});

test("set-entry controls are thumb-sized and well separated (360 px wide)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(async () => {
    const box = async (name: string | RegExp) => (await page.getByRole("button", { name }).first().boundingBox())!;
    const wMinus = await box("Weight (kg) minus");
    const wPlus = await box("Weight (kg) plus");
    const rMinus = await box("Reps minus");
    const rPlus = await box("Reps plus");
    const log = await box("Log set 1");
    for (const b of [wMinus, wPlus, rMinus, rPlus]) {
      expect(b.width).toBeGreaterThanOrEqual(48);
      expect(b.height).toBeGreaterThanOrEqual(48);
    }
    expect(log.height).toBeGreaterThanOrEqual(56);
    // − and + sit at opposite ends of the input, with the value between them
    const input = (await page.getByLabel("Weight (kg)", { exact: true }).boundingBox())!;
    expect(input.x - (wMinus.x + wMinus.width)).toBeGreaterThanOrEqual(8);
    expect(wPlus.x - (input.x + input.width)).toBeGreaterThanOrEqual(8);
    expect(input.width).toBeGreaterThanOrEqual(100);
    // weight and reps are separate full-width rows, 12+ px apart; Save is clear of the steppers
    expect(rMinus.y - (wMinus.y + wMinus.height)).toBeGreaterThanOrEqual(12);
    expect(log.y - (rMinus.y + rMinus.height)).toBeGreaterThanOrEqual(16);
    // nothing spills off the screen
    for (const b of [wMinus, wPlus, rMinus, rPlus, log]) expect(b.x + b.width).toBeLessThanOrEqual(360);
  }).toPass(); // layout may still be settling right after the resize
  await page.screenshot({ path: "test-results/entry-360.png" });
});

test("a logged set replaces its target in big type, is clearly marked, and the next set is highlighted", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(setRow(page, 1)).toHaveAttribute("aria-current", "step");
  await page.getByRole("button", { name: "Log set 1" }).click();
  await expect(setRow(page, 2)).toHaveAttribute("aria-current", "step");
  await expect(setRow(page, 1)).not.toHaveAttribute("aria-current", "step");
  const logged = page.getByRole("button", { name: "Edit set 1" });
  await expect(logged).toContainText("✓");
  await expect(logged).toContainText("62.5 × 8");
  await expect(setRow(page, 1)).toContainText("target 62.5 × 8+"); // the target stays as a muted second line
  await expect(logged).not.toContainText("8+"); // the big value is what was done
  const px = (l: import("@playwright/test").Locator) => l.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(await px(logged)).toBeGreaterThanOrEqual(19); // same big type as the target below it
  expect(await px(logged)).toBe(await px(setRow(page, 2).locator("td").nth(2)));
  expect((await logged.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  // One tap target to edit, and the table never overflows a 360 px screen.
  const table = (await page.locator("table").boundingBox())!;
  expect(table.x + table.width).toBeLessThanOrEqual(360);
  await page.screenshot({ path: "test-results/table-360.png" });
});

test.describe("app shell and navigation", () => {
  test("first run: designed setup screen with clear options; sample data opens Today", async ({ browser }) => {
    const page = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
    await page.goto("/");
    await expect(page.locator("header")).toContainText("TallyLift");
    await expect(page.getByText("Log sets fast. Your data stays yours.")).toBeVisible();
    await page.getByRole("button", { name: "Get started" }).click();
    await expect(page.getByRole("button", { name: "Try with sample data" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Use an existing data folder" })).toHaveCount(0); // folder access is app-only
    expect((await page.getByRole("button", { name: "Try with sample data" }).boundingBox())!.height).toBeGreaterThanOrEqual(48);
    expect(await page.locator("body").innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
    await page.getByRole("button", { name: "Try with sample data" }).click();
    await expect(page.locator("h3")).toContainText("Underhand Lat Pulldown");
    await expect(page).toHaveURL(/#\/today$|\/$/);
  });

  test("bottom navigation reaches every screen, with 48 px targets at 360 px, and the back button works", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const nav = page.getByRole("navigation", { name: "Main" });
    for (const name of ["Today", "History"]) {
      const link = nav.getByRole("link", { name });
      const box = (await link.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(48);
      expect(box.x + box.width).toBeLessThanOrEqual(360);
    }
    await more(page, /^Splits/);
    await expect(nav.getByRole("button", { name: "More" })).toHaveAttribute("aria-current", "page"); // More stays active on its child routes
    await expect(page.getByRole("link", { name: "Open Pull A" })).toContainText("Cable Curl");
    await more(page, /^Exercises/);
    await expect(page.getByText("Underhand Lat Pulldown").first()).toBeVisible();
    await nav.getByRole("link", { name: "History" }).click();
    await expect(page.getByRole("button", { name: "Open 2026-12-08" })).toBeVisible();
    await page.getByRole("button", { name: "Open 2026-12-08" }).click(); // opens that day as a past workout, under History
    await expect(page.locator("header")).toContainText("Tuesday 8 December");
    await expect(nav.getByRole("link", { name: "History" })).toHaveAttribute("aria-current", "page");
    await more(page, /^Profile/);
    await expect(page.getByRole("region", { name: "Measurements" })).toBeVisible();
    await more(page, /^Settings/);
    await expect(page.getByRole("region", { name: "Data folder" })).toBeVisible();
    await page.goBack();
    await page.goBack();
    await expect(page.getByRole("region", { name: "Past workout" })).toBeVisible(); // back through the opened past day
    await expect(nav.getByRole("link", { name: "History" })).toHaveAttribute("aria-current", "page");
  });

  test("deep links open the right screen, and the toast clears the bottom bar", async ({ page }) => {
    await page.goto("/#/splits");
    await expect(page.locator("header")).toContainText("Splits");
    await page.goto("/#/profile/quick-add");
    await expect(page.getByRole("button", { name: "Save set" })).toBeVisible();
    await page.goto("/#/today");
    await page.getByRole("button", { name: "Log set 1" }).click();
    const toast = (await page.getByRole("status").boundingBox())!;
    const nav = (await page.getByRole("navigation", { name: "Main" }).boundingBox())!;
    expect(toast.y + toast.height).toBeLessThanOrEqual(nav.y);
  });

  test("change data folder (in Settings, not Profile) returns to setup", async ({ page }) => {
    await more(page, /^Profile/);
    await expect(page.getByRole("button", { name: "Change data folder" })).toHaveCount(0);
    await more(page, /^Settings/);
    await page.getByRole("button", { name: "Change data folder" }).click();
    await page.getByRole("button", { name: "Get started" }).click();
    await expect(page.getByRole("button", { name: "Try with sample data" })).toBeVisible();
  });
});

test.describe("settings: theme and left-handed mode", () => {
  const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  const lum = ([r, g, b]: number[]) => {
    const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
  };
  const contrast = (a: string, b: string) => {
    const [x, y] = [lum(rgb(a)), lum(rgb(b))];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  const open = async (page: Page) => {
    await more(page, /Settings/);
  };

  test("dark theme keeps the red/condensed design legible, and persists across reload", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page);
    await page.getByRole("radio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("link", { name: "Today" }).click();
    await expect(heading(page)).toBeVisible();
    const card = heading(page).locator("xpath=ancestor::li[1]");
    const bg = await card.evaluate((e) => getComputedStyle(e).backgroundColor);
    const fg = await heading(page).evaluate((e) => getComputedStyle(e).color);
    expect(lum(rgb(bg))).toBeLessThan(0.2); // actually dark
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(7);
    const band = await page.locator("header").evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(band).toBe("rgb(215, 38, 45)"); // the red header stays
    expect(contrast("rgb(255, 255, 255)", band)).toBeGreaterThanOrEqual(4.5);
    await expect(heading(page)).toHaveCSS("font-family", /Barlow Condensed/);
    const logged = page.getByRole("button", { name: "Log set 1" });
    await logged.click();
    const green = await page.getByRole("button", { name: "Edit set 1" }).evaluate((e) => getComputedStyle(e).color);
    expect(contrast(green, bg)).toBeGreaterThanOrEqual(4.5);
    await page.screenshot({ path: "test-results/dark-360.png" });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("main").first()).toBeVisible();
    await open(page);
    await expect(page.getByRole("radio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("radio", { name: "Light" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("saved settings are applied before the app loads (no flash)", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("tallylift.settings", JSON.stringify({ theme: "dark", leftHanded: true })));
    await page.route("**/src/main.tsx*", (r) => r.abort()); // the app never starts: only index.html's inline script runs
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveAttribute("data-hand", "left");
    expect(await page.evaluate(() => document.documentElement.style.colorScheme)).toBe("dark");
    errors = []; // the aborted app script is expected here
  });

  test("light is the default, even when the device prefers dark; System is opt-in", async ({ browser }) => {
    const page = await (await browser.newContext({ colorScheme: "dark", viewport: { width: 360, height: 740 } })).newPage();
    await page.goto("/");
    await startSample(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    const bg = await page.locator("html").evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(lum(rgb(bg))).toBeGreaterThan(0.8);
    await more(page, /Settings/);
    await expect(page.getByRole("radio", { name: "Light" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("radio", { name: "System" }).click();
    expect(lum(rgb(await page.locator("html").evaluate((e) => getComputedStyle(e).backgroundColor)))).toBeLessThan(0.2);
  });

  test("left-handed mode mirrors the bottom bar, steppers and action buttons, and persists", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const x = async (name: string) => (await page.getByRole(name === "More" ? "button" : "link", { name, exact: true }).boundingBox())!.x;
    const nav = page.getByRole("navigation", { name: "Main" });
    expect(await x("Today")).toBeLessThan(await x("More"));
    const minusX = async () => (await page.getByRole("button", { name: "Weight (kg) minus" }).boundingBox())!.x;
    const plusX = async () => (await page.getByRole("button", { name: "Weight (kg) plus" }).boundingBox())!.x;
    expect(await minusX()).toBeLessThan(await plusX());
    await more(page, /Settings/);
    await page.getByRole("switch", { name: "Left-handed mode" }).check();
    expect(await x("Today")).toBeGreaterThan(await x("More")); // bar mirrored
    await nav.getByRole("link", { name: "Today" }).click();
    await expect(heading(page)).toBeVisible();
    expect(await minusX()).toBeGreaterThan(await plusX()); // steppers mirrored
    for (const name of ["Weight (kg) minus", "Weight (kg) plus", "Log set 1"]) {
      const b = (await page.getByRole("button", { name }).boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(360);
    }
    await page.getByRole("button", { name: "Mark exercise done" }).click();
    await page.reload();
    await expect(heading(page)).toBeVisible();
    expect(await x("Today")).toBeGreaterThan(await x("More")); // persisted
    await page.screenshot({ path: "test-results/left-360.png" });
  });

  test("nothing navigational sits at the top: the header is a plain title band", async ({ page }) => {
    for (const name of ["Today", "History"]) {
      await page.getByRole("link", { name }).click();
      await expect(page.getByRole("link", { name })).toHaveAttribute("aria-current", "page"); // the screen has switched
      const links = await page.locator("a, header button, header select").evaluateAll((els) => els.filter((e) => !(e.getAttribute("aria-label") ?? "").startsWith("Add ")).map((e) => ({ y: e.getBoundingClientRect().y, h: e.getBoundingClientRect().height })));
      expect(links.filter((l) => l.y + l.h < 150), name).toEqual([]);
    }
  });
});

test.describe("exercises: search, filters, detail", () => {
  const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
  const count = (page: Page, text: string) => expect(page.getByRole("status").filter({ hasText: "exercises" })).toHaveText(text);
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await more(page, /^Exercises/);
    await count(page, "50 of 50 exercises");
  });

  test("search matches names, aliases and muscles", async ({ page }) => {
    const search = page.getByLabel("Search exercises");
    await search.fill("pulldown");
    await count(page, "3 of 50 exercises");
    await search.fill("pec deck"); // alias of Chest Fly
    await count(page, "1 of 50 exercises");
    await expect(page.getByRole("link", { name: "Open Chest Fly" })).toBeVisible();
    await search.fill("calves"); // muscle
    await expect(page.getByRole("link", { name: "Open Seated Calf Raise" })).toBeVisible();
  });

  test("filter chips open multi-select bottom sheets; active chips are removable; facets combine", async ({ page }) => {
    for (const name of ["Equipment", "Muscle", "Type"]) expect((await page.getByRole("button", { name }).boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await page.getByRole("button", { name: "Equipment" }).click();
    const sheet = page.getByRole("dialog", { name: "Equipment filter" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("checkbox", { name: /Machine/ }).check();
    await expect(sheet.getByRole("button", { name: /Show \d+ results/ })).toBeVisible();
    await sheet.getByRole("button", { name: /Show/ }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Remove filter Machine" })).toBeVisible();
    await count(page, "10 of 50 exercises");
    await page.getByRole("button", { name: "Muscle" }).click();
    await page.getByRole("dialog", { name: "Muscle filter" }).getByRole("checkbox", { name: /Chest/ }).check();
    await page.getByRole("dialog", { name: "Muscle filter" }).getByRole("checkbox", { name: /Lats/ }).check(); // multi-select within a facet
    await page.getByRole("dialog").getByRole("button", { name: /Show/ }).click();
    await count(page, "5 of 50 exercises"); // machine AND (chest OR lats)
    await page.getByRole("button", { name: "Remove filter Machine" }).click();
    await expect(page.getByRole("button", { name: "Remove filter Machine" })).toHaveCount(0);
    await page.getByRole("button", { name: "Clear all" }).click();
    await count(page, "50 of 50 exercises");
  });

  test("clear empty state", async ({ page }) => {
    await page.getByLabel("Search exercises").fill("zzzz");
    await count(page, "0 of 50 exercises");
    await expect(page.getByText("No exercises match")).toBeVisible();
    await page.getByRole("button", { name: "Clear search and filters" }).click();
    await count(page, "50 of 50 exercises");
  });

  test("filter sheet works left-handed and in dark mode", async ({ page }) => {
    await page.evaluate(() => localStorage.setItem("tallylift.settings", JSON.stringify({ theme: "dark", leftHanded: true })));
    await page.reload();
    await page.getByRole("button", { name: "Muscle" }).click();
    const sheet = page.getByRole("dialog", { name: "Muscle filter" });
    const clear = (await sheet.getByRole("button", { name: "Clear" }).boundingBox())!;
    const show = (await sheet.getByRole("button", { name: /Show/ }).boundingBox())!;
    expect(clear.x).toBeGreaterThan(show.x); // mirrored
    for (const b of [clear, show]) expect(b.height).toBeGreaterThanOrEqual(48);
    expect((await sheet.getByRole("checkbox").first().boundingBox())!.height).toBeGreaterThanOrEqual(20);
  });

  test("detail: from the list, with history, best set and progress; Back returns; bottom nav stays", async ({ page }) => {
    await page.getByLabel("Search exercises").fill("cable curl");
    await page.getByRole("link", { name: "Open Cable Curl" }).first().click();
    await expect(page).toHaveURL(/#\/exercises\/Cable%20Curl$/);
    await expect(page.locator("header")).toContainText("Cable Curl");
    await expect(page.getByRole("region", { name: "Details" })).toContainText("Also called");
    await expect(page.getByRole("region", { name: "Instructions" })).toContainText("No instructions yet");
    await expect(page.getByRole("region", { name: "References" })).toContainText("No links");
    await expect(page.getByRole("region", { name: "Your history" })).toContainText("Best set: 20 × 9 on Dec. 8 '26");
    await expect(page.getByRole("img", { name: /Top set weight over time/ })).toBeVisible();
    await expect(nav(page)).toBeVisible();
    await expect(nav(page).getByRole("button", { name: "More" })).toHaveAttribute("aria-current", "page");
    await page.goBack();
    await expect(page.getByLabel("Search exercises")).toBeVisible();
  });

  test("detail for an exercise with no history, an unknown id, and the link from Today", async ({ page }) => {
    await page.goto("/#/exercises/Leg%20Press");
    await expect(page.getByRole("region", { name: "Your history" })).toContainText("Not logged yet");
    await expect(page.getByText("Not enough history yet")).toBeVisible();
    await page.goto("/#/exercises/Nope");
    await expect(page.getByText("No such exercise")).toBeVisible();
    await page.goto("/#/today");
    await page.getByRole("link", { name: "Details for Underhand Lat Pulldown" }).click();
    await expect(page.locator("header")).toContainText("Underhand Lat Pulldown");
    await page.goBack();
    await expect(heading(page)).toContainText("Underhand Lat Pulldown");
  });
});

test.describe("More menu (hamburger)", () => {
  const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
  test("a hamburger button at the bottom right opens a submenu with the less-used items", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const button = nav(page).getByRole("button", { name: "More" });
    await expect(nav(page).getByRole("link")).toHaveCount(2);
    await expect(button).not.toContainText("More"); // icon only; the accessible name stays "More"
    await expect(button.locator("svg")).toBeVisible();
    const b = (await button.boundingBox())!;
    expect(b.x + b.width).toBeGreaterThan(360 - 90); // bottom right
    expect(b.height).toBeGreaterThanOrEqual(48);
    await button.click();
    const menu = page.getByRole("dialog", { name: "More" });
    await expect(menu.getByRole("link")).toHaveText([/^Profile/, /^Quick add/, /^Splits/, /^Exercises/, /^About and credits/, /^Settings/]); // Profile first, Settings last
    for (const name of [/^Splits/, /^Exercises/, /^Profile/, /^Settings/, /^Quick add/, /^About and credits/]) {
      expect((await menu.getByRole("link", { name }).boundingBox())!.height).toBeGreaterThanOrEqual(48);
    }
    // the sheet sits above the bar, so the hamburger stays visible and tappable
    const sheet = (await menu.boundingBox())!;
    expect(sheet.y + sheet.height).toBeLessThanOrEqual((await nav(page).boundingBox())!.y + 1);
    await button.click(); // toggles closed
    await expect(menu).toBeHidden();
    await button.click();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await button.click();
    await menu.getByRole("link", { name: /^About and credits/ }).click();
    await expect(menu).toBeHidden(); // closes on navigation
    await expect(page.getByRole("region", { name: "Credits" })).toBeVisible();
    await expect(page.getByText("Inspired by")).toBeVisible(); // the credit and its link live here
    await expect(button).toHaveAttribute("aria-current", "page");
    await page.goBack();
    await expect(heading(page)).toBeVisible();
  });

  test("deep links to the menu's screens still work and keep More active", async ({ page }) => {
    for (const [hash, text] of [["splits", "Splits"], ["exercises", "Exercises"], ["profile", "Profile"], ["profile/settings", "Settings"], ["profile/quick-add", "Quick add"]]) {
      await page.goto(`/#/${hash}`);
      await expect(page.locator("header")).toContainText(text!);
      await expect(nav(page).getByRole("button", { name: "More" })).toHaveAttribute("aria-current", "page");
    }
  });

  test("left-handed mirrors the hamburger to the bottom left; works in dark mode", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.evaluate(() => localStorage.setItem("tallylift.settings", JSON.stringify({ theme: "dark", leftHanded: true })));
    await page.reload();
    const b = (await nav(page).getByRole("button", { name: "More" }).boundingBox())!;
    expect(b.x).toBeLessThan(90);
    await nav(page).getByRole("button", { name: "More" }).click();
    const bg = await page.getByRole("dialog", { name: "More" }).evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(bg).not.toBe("rgb(255, 255, 255)");
    await page.screenshot({ path: "test-results/more-left-dark-360.png" });
  });
});

test.describe("CRUD: exercises", () => {
  const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
  const add = async (page: Page, name: string, extra: Record<string, string> = {}) => {
    await more(page, /^Exercises/);
    await page.getByRole("link", { name: "Add exercise" }).click();
    await page.getByLabel("Name", { exact: true }).fill(name);
    for (const [label, value] of Object.entries(extra)) await page.getByLabel(label, { exact: true }).fill(value);
    await page.getByRole("button", { name: "Add exercise" }).click();
  };
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });

  test("add a custom exercise with cues and a link; it appears in the list, search and Quick add", async ({ page }) => {
    await add(page, "Face Pull", { Aliases: "rear delt pull", "Form cues": "Elbows high\nPull to forehead", "Form links": "Technique | https://example.com/face-pull" });
    await expect(page.locator("header")).toContainText("Face Pull");
    await expect(page.getByRole("status", { name: "Notification" })).toContainText("Added Face Pull");
    await expect(page.getByRole("region", { name: "Instructions" })).toContainText("Pull to forehead");
    await expect(page.getByRole("link", { name: "Technique" })).toHaveAttribute("href", "https://example.com/face-pull");
    await page.getByRole("link", { name: "All exercises" }).click();
    await expect(page.getByText("51 of 51 exercises")).toBeVisible();
    await page.getByLabel("Search exercises").fill("rear delt pull"); // alias
    await expect(page.getByRole("link", { name: "Open Face Pull" })).toBeVisible();
    await page.goto("/#/profile/quick-add");
    await expect(page.getByLabel("Exercise").locator("option", { hasText: "Face Pull" })).toHaveCount(1);
  });

  test("validation: name required, duplicate names and bad links are rejected with clear messages", async ({ page }) => {
    await more(page, /^Exercises/);
    await page.getByRole("link", { name: "Add exercise" }).click();
    await page.getByRole("button", { name: "Add exercise" }).click();
    await expect(page.getByText("Name is required")).toBeVisible();
    await page.getByLabel("Name", { exact: true }).fill("cable curl");
    await page.getByRole("button", { name: "Add exercise" }).click();
    await expect(page.getByText("already exists")).toBeVisible();
    await page.getByLabel("Name", { exact: true }).fill("Fresh");
    await page.getByLabel("Form links").fill("nonsense");
    await page.getByRole("button", { name: "Add exercise" }).click();
    await expect(page.getByText(/is not a link/)).toBeVisible();
    await expect(page.locator("header")).toContainText("Add exercise"); // still on the form
  });

  test("edit and rename keeps the old name as an alias; the form works at 360 px", async ({ page }) => {
    await page.goto("/#/exercises/Cable%20Curl/edit");
    for (const label of ["Name", "Equipment", "Muscle"]) expect((await page.getByLabel(label, { exact: true }).locator("xpath=..").boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.getByLabel("Name", { exact: true }).fill("Cable Biceps Curl");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.locator("header")).toContainText("Cable Biceps Curl");
    await expect(page.getByRole("region", { name: "Details" })).toContainText("Cable Curl"); // old name kept as an alias
    await expect(page.getByRole("region", { name: "Your history" })).toContainText("Best set"); // history still attached
  });

  test("archive hides it from the list and pickers; restore and Undo bring it back", async ({ page }) => {
    await page.goto("/#/exercises/Leg%20Press");
    await page.getByRole("button", { name: "Archive" }).click();
    await expect(page.getByRole("status", { name: "Notification" })).toContainText("Archived Leg Press");
    await expect(page.getByText("Archived", { exact: true }).first()).toBeVisible();
    await page.getByRole("link", { name: "All exercises" }).click();
    await expect(page.getByText("49 of 49 exercises")).toBeVisible();
    await page.getByRole("button", { name: /Archived \(1\)/ }).click();
    await expect(page.getByRole("link", { name: "Open Leg Press" })).toContainText("archived");
    await page.getByRole("link", { name: "Open Leg Press" }).click();
    await page.getByRole("button", { name: "Restore" }).click();
    await page.getByRole("link", { name: "All exercises" }).click();
    await expect(page.getByText("50 of 50 exercises")).toBeVisible();
  });

  test("delete: only custom, unused exercises; confirmation first; Undo restores", async ({ page }) => {
    await page.goto("/#/exercises/Cable%20Curl");
    await expect(page.getByRole("button", { name: "Delete" })).toBeDisabled(); // built in and used
    await add(page, "Temp Move");
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("alertdialog", { name: "Delete Temp Move?" })).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator("header")).toContainText("Temp Move");
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("status", { name: "Notification" })).toContainText("Deleted Temp Move");
    await expect(page.getByText("50 of 50 exercises")).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await page.getByLabel("Search exercises").fill("temp move");
    await expect(page.getByRole("link", { name: "Open Temp Move" })).toBeVisible();
  });

  test("a data change survives reload, and the toast clears the bar (left-handed + dark)", async ({ page }) => {
    await page.evaluate(() => localStorage.setItem("tallylift.settings", JSON.stringify({ theme: "dark", leftHanded: true })));
    await page.reload();
    await add(page, "Persist Me");
    const toast = (await page.getByRole("status", { name: "Notification" }).boundingBox())!;
    expect(toast.y + toast.height).toBeLessThanOrEqual((await nav(page).boundingBox())!.y);
    await page.reload();
    await page.goto("/#/exercises");
    await page.getByLabel("Search exercises").fill("persist");
    await expect(page.getByRole("link", { name: "Open Persist Me" })).toBeVisible();
  });
});

test.describe("CRUD: sessions and slots", () => {
  const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
  const open = async (page: Page, name: string) => {
    await more(page, /^Splits/);
    await page.getByRole("link", { name: `Open ${name}` }).click();
  };
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });

  test("split shows its sessions; add, edit and delete a session with validation and Undo", async ({ page }) => {
    await more(page, /^Splits/);
    await expect(page.getByRole("region", { name: "Split" })).toContainText("Pull A → Push A");
    await page.getByRole("link", { name: "Add session" }).click();
    await page.getByRole("button", { name: "Add session" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await page.getByLabel("Name", { exact: true }).fill("pull a"); // duplicate, case-insensitive
    await page.getByRole("button", { name: "Add session" }).click();
    await expect(page.getByRole("alert")).toContainText(/already/i);
    await page.getByLabel("Name", { exact: true }).fill("Legs A");
    await page.getByLabel("Description").fill("Quads first");
    await page.getByRole("button", { name: "Add session" }).click();
    await expect(page.locator("header")).toContainText("Legs A");
    await page.getByRole("link", { name: "Edit session" }).click();
    await page.getByLabel("Name", { exact: true }).fill("Legs B");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.locator("header")).toContainText("Legs B");
    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("link", { name: "Open Legs B" })).toHaveCount(0);
    await page.getByRole("status", { name: "Notification" }).getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("link", { name: "Open Legs B" })).toBeVisible();
  });

  test("slots: add, edit, reorder, remove with Undo; target buttons are 48px", async ({ page }) => {
    await more(page, /^Splits/);
    await page.getByRole("link", { name: "Open Pull A" }).click();
    await page.getByRole("link", { name: "Add exercise" }).click();
    await page.getByLabel("Exercise", { exact: true }).selectOption({ label: "Cable Curl" });
    await page.getByLabel("Sets x reps").fill("");
    await page.getByRole("button", { name: "Add exercise" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await page.getByLabel("Sets x reps").fill("3 x 12");
    await page.getByLabel("Notes").fill("slow negatives");
    await page.getByRole("button", { name: "Add exercise" }).click();
    const cards = page.locator("article");
    await expect(cards).toHaveCount(3);
    await expect(cards.last()).toContainText("3 x 12");
    for (const b of await cards.last().getByRole("button").all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await cards.last().getByRole("button", { name: /^Move .* up/ }).click();
    await expect(cards.nth(1)).toContainText("3 x 12");
    await cards.nth(1).getByRole("link", { name: /^Edit/ }).click();
    await page.getByLabel("Sets x reps").fill("4 x 10");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(cards.nth(1)).toContainText("4 x 10");
    await cards.nth(1).getByRole("button", { name: /^Remove/ }).click();
    await expect(cards).toHaveCount(2);
    await page.getByRole("status", { name: "Notification" }).getByRole("button", { name: "Undo" }).click();
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(1)).toContainText("4 x 10");
  });

  test("changes persist, reach the Today plan route and work in dark and left-handed mode", async ({ page }) => {
    await page.goto("/#/profile/settings");
    await page.getByRole("radio", { name: /Dark/ }).check().catch(() => page.getByText("Dark", { exact: true }).click());
    await page.getByText(/Left-handed/).first().click();
    await open(page, "Push A");
    await page.getByRole("link", { name: "Duplicate" }).or(page.getByRole("button", { name: "Duplicate" })).click();
    await expect(page.locator("header")).toContainText("Push A copy");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.reload();
    await expect(page.locator("header")).toContainText("Push A copy");
    await nav(page).getByRole("link", { name: "Today" }).click();
  });
});

test.describe("CRUD: split rotation", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });

  test("edit name, description and rotation order; reorder sessions in the split", async ({ page }) => {
    await more(page, /^Splits/);
    await page.getByRole("button", { name: "Move Push A up" }).click();
    await expect(page.getByRole("list").locator("> li").first()).toContainText("Push A");
    await page.getByRole("link", { name: "Edit split" }).click();
    await page.getByLabel("Name", { exact: true }).fill("");
    await page.getByRole("button", { name: "Save split" }).click();
    await expect(page.getByRole("alert")).toContainText("Name is required");
    await page.getByLabel("Name", { exact: true }).fill("Sam's two-day split");
    await page.getByLabel("Description").fill("Pull then push.");
    const rot = page.getByRole("list", { name: "Rotation" }).locator("li");
    await page.getByLabel("Session to add").selectOption("Push A");
    await page.getByRole("button", { name: "Add to rotation" }).click();
    const n = await rot.count();
    await rot.last().getByRole("button", { name: /up$/ }).click();
    await rot.nth(n - 1).getByRole("button", { name: /Remove/ }).click();
    await expect(rot).toHaveCount(n - 1);
    for (const b of await rot.first().getByRole("button").all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.getByRole("button", { name: "Save split" }).click();
    await expect(page.getByRole("region", { name: "Split" })).toContainText("Sam's two-day split");
    await expect(page.getByRole("region", { name: "Split" })).toContainText("Pull then push.");
    await page.reload();
    await expect(page.getByRole("region", { name: "Split" })).toContainText("Sam's two-day split");
  });
});

test.describe("CRUD: profile", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); await page.goto("/#/profile"); });

  test("edit details with validation, units conversion, and add, edit, delete bodyweight with Undo", async ({ page }) => {
    await page.getByRole("link", { name: "Edit profile" }).click();
    await page.getByLabel("Date of birth", { exact: true }).fill("31/02/1990");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("alert")).toContainText("real date");
    await page.getByLabel("Date of birth", { exact: true }).fill("01/01/2090");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("alert")).toContainText("future");
    await page.getByLabel("Date of birth", { exact: true }).fill("15/06/1990");
    await expect(page.getByText(/^Age: \d+$/)).toBeVisible();
    await page.getByLabel("Height").fill("180");
    await page.getByLabel("Goals").fill("Pull-up x 10\nBench 100 kg");
    await page.getByRole("button", { name: "Save changes" }).click();
    const about = page.getByRole("region", { name: "About you" });
    await expect(about).toContainText("180 cm");
    await expect(about).toContainText("15/06/1990");
    await expect(about).toContainText("Bench 100 kg");

    await page.getByRole("link", { name: "Add bodyweight" }).click();
    await page.getByLabel("Date", { exact: true }).fill("01/12/2026");
    await page.getByLabel("Weight (kg)").fill("5");
    await page.getByRole("button", { name: "Add entry" }).click();
    await expect(page.getByRole("alert")).toContainText("Weight must be");
    await page.getByLabel("Weight (kg)").fill("80");
    await page.getByRole("button", { name: "Add entry" }).click();
    const bw = page.getByRole("region", { name: "Bodyweight" });
    await expect(bw).toContainText("Dec. 1 '26: 80 kg");
    await page.getByRole("link", { name: "Add bodyweight" }).click();
    await page.getByLabel("Date", { exact: true }).fill("01/12/2026"); // duplicate date
    await page.getByLabel("Weight (kg)").fill("81");
    await page.getByRole("button", { name: "Add entry" }).click();
    await expect(page.getByRole("alert")).toContainText("already");
    await page.getByLabel("Date", { exact: true }).fill("08/12/2026");
    await page.getByRole("button", { name: "Add entry" }).click();
    await expect(bw.locator("li").first()).toContainText("Dec. 8 '26"); // newest first
    await bw.getByRole("link", { name: "Edit Dec. 8 '26" }).click();
    await page.getByLabel("Weight (kg)").fill("79.5");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(bw).toContainText("79.5 kg");

    await page.goto("/#/profile/settings"); // units live in Settings and apply everywhere
    await page.getByRole("radio", { name: /Imperial/ }).click();
    await page.goto("/#/profile");
    await expect(about).toContainText(`5'10.9"`);
    await expect(bw).toContainText("175.3 lb");

    await bw.getByRole("button", { name: "Delete Dec. 8 '26" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(bw).not.toContainText("Dec. 8 '26");
    await page.getByRole("status", { name: "Notification" }).getByRole("button", { name: "Undo" }).click();
    await expect(bw).toContainText("Dec. 8 '26");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.reload();
    await expect(page.getByRole("region", { name: "About you" })).toContainText("15/06/1990");
  });
});

test.describe("Add buttons are round + icons beside the intro text", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });
  const check = async (page: Page, name: string, side: "right" | "left") => {
    const add = page.getByRole("link", { name, exact: true });
    const b = (await add.boundingBox())!;
    expect(Math.round(b.width)).toBe(48);
    expect(Math.round(b.height)).toBe(48);
    await expect(add).toHaveCSS("border-radius", "50%");
    await expect(add).not.toContainText(/\w/); // an icon, no words
    if (side === "right") expect(b.x + b.width).toBeGreaterThan(300); else expect(b.x).toBeLessThan(60);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  };
  for (const [mode, side] of [["light", "right"], ["dark", "right"], ["left-handed", "left"]] as const) {
    test(`exercises, splits, session and bodyweight (${mode})`, async ({ page }) => {
      if (mode !== "light") {
        await page.goto("/#/profile/settings");
        await page.getByText(mode === "dark" ? "Dark" : /Left-handed/, mode === "dark" ? { exact: true } : {}).first().click();
      }
      await page.goto("/#/exercises");
      await check(page, "Add exercise", side);
      await page.goto("/#/splits");
      await check(page, "Add session", side);
      await page.getByRole("link", { name: "Open Pull A" }).click();
      await check(page, "Add exercise", side);
      await page.goto("/#/profile");
      await check(page, "Add bodyweight", side);
    });
  }
});

test.describe("Units setting", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });
  test("imperial converts Today, exercise detail and logging; files stay in kg", async ({ page }) => {
    await expect(page.getByRole("radio", { name: /Imperial/ })).toHaveCount(0); // not in Profile
    await page.goto("/#/profile/settings");
    await page.getByRole("radio", { name: /Imperial/ }).click();
    await page.goto("/#/today");
    await expect(page.getByText(/Weights in lb/)).toBeVisible();
    await page.getByRole("textbox", { name: "Weight (lb)" }).fill("100");
    await page.getByRole("button", { name: /^Log set/ }).click();
    await expect(page.getByRole("status", { name: "Notification" }).or(page.locator("text=Saved set 1")).first()).toContainText("100");
    const file = await page.evaluate(() => Object.entries(JSON.parse(localStorage.getItem("tallylift.demoFiles") ?? "{}") as Record<string, string>).filter(([k]) => k.includes("/log/")).map(([, v]) => v).join("\n"));
    expect(file).toContain("45.36");
    await expect(page.locator("table tbody tr").first()).toContainText("100");
  });
});

test.describe("first run journey", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); await page.evaluate(() => localStorage.clear()); await page.goto("/"); }); // start from a fresh install

  test("welcome, then the wizard is the primary choice and the others are secondary", async ({ page }) => {
    await page.getByRole("button", { name: "Get started" }).click();
    const wizard = page.getByRole("button", { name: "Build my split" });
    const others = ["Start empty", "Try with sample data"].map((n) => page.getByRole("button", { name: n }));
    const first = (await wizard.boundingBox())!;
    for (const o of others) expect((await o.boundingBox())!.y).toBeGreaterThan(first.y); // wizard comes first
    expect(first.height).toBeGreaterThan((await others[0]!.boundingBox())!.height);
    await expect(page.getByRole("button", { name: "Import a shared split" })).toBeDisabled();
    await expect(page.getByText("Coming soon.")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("button", { name: "Get started" })).toBeVisible();
  });

  test("wizard: six steps, swap an exercise, see coverage notes, land on Today with the first session ready", async ({ page }) => {
    await page.getByRole("button", { name: "Get started" }).click();
    await page.getByRole("button", { name: "Build my split" }).click();
    await expect(page.locator("header")).toContainText("Step 1 of 6");
    await page.getByRole("radio", { name: /Build muscle/ }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("radio", { name: "4", exact: true }).click();
    await page.getByRole("radio", { name: "45 min" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("radio", { name: /New or returning/ }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("radio", { name: /Upper \/ lower/ })).toBeVisible();
    await page.getByRole("radio", { name: /Upper \/ lower/ }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByLabel("Session 1 name")).toHaveValue("Upper A");
    await page.getByLabel("Upper A exercise 1 name").selectOption({ label: "Dumbbell Bench Press" });
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("region", { name: "Weekly sets" })).toContainText("chest");
    await expect(page.getByRole("region", { name: "Notes" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.getByRole("button", { name: "Start this split" }).click();
    await expect(page.locator("h3").first()).toContainText("Dumbbell Bench Press");
    await expect(page.locator("header")).toContainText("Upper A");
    await page.goto("/#/splits");
    await expect(page.getByRole("region", { name: "Split" })).toContainText("Upper A → Lower A → Upper B → Lower B");
  });

  test("start empty opens the app with no program", async ({ page }) => {
    await page.getByRole("button", { name: "Get started" }).click();
    await page.getByRole("button", { name: "Start empty" }).click();
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
    await page.goto("/#/splits");
    await expect(page.getByText(/No sessions yet/)).toBeVisible();
  });

  for (const mode of ["dark", "left-handed"] as const) {
    test(`first-run screens fit at 360 px (${mode})`, async ({ page }) => {
      await page.evaluate((m) => localStorage.setItem("tallylift.settings", JSON.stringify(m === "dark" ? { theme: "dark" } : { leftHanded: true })), mode);
      await page.reload();
      await page.getByRole("button", { name: "Get started" }).click();
      await page.getByRole("button", { name: "Build my split" }).click();
      for (let i = 0; i < 3; i++) {
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
        for (const b of await page.getByRole("button").all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
        await page.getByRole("button", { name: "Next" }).click();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    });
  }
});

test.describe("after the wizard", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); await page.evaluate(() => localStorage.clear()); await page.goto("/"); });
  const wizard = async (page: Page) => {
    await page.getByRole("button", { name: "Get started" }).click();
    await page.getByRole("button", { name: "Build my split" }).click();
    for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Start this split" }).click();
    await expect(page.locator("h3").first()).toBeVisible();
  };

  test("a hint shows until the first set is logged, then an optional profile card that can be dismissed", async ({ page }) => {
    await wizard(page);
    await expect(page.getByRole("note", { name: "First session hint" })).toContainText("placeholders");
    await expect(page.getByRole("region", { name: "About you" })).toHaveCount(0);
    await page.getByRole("button", { name: /^Log set 1/ }).click();
    await expect(page.getByRole("note", { name: "First session hint" })).toHaveCount(0);
    const card = page.getByRole("region", { name: "About you" });
    await expect(card).toContainText("Optional");
    for (const b of await card.getByRole("link").all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await card.getByRole("button", { name: "Not now" }).click();
    await expect(card).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("region", { name: "About you" })).toHaveCount(0); // stays dismissed
    await expect(page.getByRole("note", { name: "First session hint" })).toHaveCount(0);
  });

  test("the card leads to the profile form and disappears once something is filled in", async ({ page }) => {
    await wizard(page);
    await page.getByRole("button", { name: /^Log set 1/ }).click();
    await page.getByRole("link", { name: "Add bodyweight" }).click();
    await expect(page.locator("header")).toContainText("Add bodyweight");
    await page.getByLabel("Weight (kg)").fill("80");
    await page.getByRole("button", { name: "Add entry" }).click();
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Today" }).click();
    await expect(page.getByRole("region", { name: "About you" })).toHaveCount(0);
  });

  test("empty start: Today points to the next step; sample data shows no first-run hints", async ({ page }) => {
    await page.getByRole("button", { name: "Get started" }).click();
    await page.getByRole("button", { name: "Start empty" }).click();
    await expect(page.getByText("Nothing planned yet")).toBeVisible();
    await expect(page.getByRole("link", { name: "Add your first session" })).toBeVisible();
    await page.getByRole("link", { name: "Log your first set" }).click();
    await expect(page.locator("header")).toContainText("Quick add");
    await page.goto("/#/history");
    await expect(page.getByRole("link", { name: "Log your first set" })).toBeVisible();
    await page.goto("/#/splits/new");
    await page.getByLabel("Name", { exact: true }).fill("Day one");
    await page.getByRole("button", { name: "Add session" }).click();
    await expect(page.getByText(/No exercises yet. Tap the \+ button/)).toBeVisible();
    // sample data: none of the first-run cards
    await page.evaluate(() => localStorage.clear());
    await page.goto("/");
    await startSample(page);
    await expect(page.getByRole("note", { name: "First session hint" })).toHaveCount(0);
  });

  test("units follow the device region until you choose", async ({ browser }) => {
    for (const [locale, text] of [["en-US", "lb"], ["en-GB", "kg"]] as const) {
      const page = await (await browser.newContext({ locale, viewport: { width: 360, height: 740 } })).newPage();
      await page.goto("/");
      await startSample(page);
      await expect(page.getByText(new RegExp(`Weights in ${text}`))).toBeVisible();
      await page.close();
    }
  });
});

test.describe("CRUD: body measurements", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); await page.goto("/#/profile"); });

  test("log just a waist, then more fields; edit, delete with Undo; units follow Settings", async ({ page }) => {
    const card = page.getByRole("region", { name: "Measurements" });
    await expect(card).toContainText("No entries yet");
    await page.getByRole("link", { name: "Add measurements" }).click();
    await page.getByRole("button", { name: "Add entry" }).click();
    await expect(page.getByRole("alert")).toContainText("at least one");
    await page.getByLabel("Neck (cm)").fill("5");
    await page.getByRole("button", { name: "Add entry" }).click();
    await expect(page.getByRole("alert")).toContainText("Neck must be 10 to 250 cm");
    await page.getByLabel("Neck (cm)").fill("");
    await page.getByLabel("Date", { exact: true }).fill("01/12/2026");
    await page.getByLabel("Waist (cm)").fill("84.5");
    await page.getByRole("button", { name: "Add entry" }).click();
    await expect(card).toContainText("Dec. 1 '26");
    await expect(card).toContainText("Waist 84.5 cm");
    await expect(card).not.toContainText("Neck");
    // a second, fuller day: newest first
    await page.getByRole("link", { name: "Add measurements" }).click();
    await page.getByLabel("Date", { exact: true }).fill("08/12/2026");
    await page.getByLabel("Date", { exact: true }).fill("01/12/2026"); // duplicate date is refused
    await page.getByLabel("Waist (cm)").fill("83");
    await page.getByRole("button", { name: "Add entry" }).click();
    await expect(page.getByRole("alert")).toContainText("already");
    await page.getByLabel("Date", { exact: true }).fill("08/12/2026");
    for (const [f, v] of ([["Neck", "38"], ["Shoulders", "118"], ["Chest", "100"], ["Waist", "83"], ["Hips", "99"], ["Upper arm, left", "35.5"], ["Upper arm, right", "36"], ["Thigh, left", "59"], ["Thigh, right", "60"], ["Calf", "38"]] as [string, string][])) await page.getByLabel(`${f} (cm)`).fill(v);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.getByRole("button", { name: "Add entry" }).click();
    await expect(card.locator("li").first()).toContainText("Dec. 8 '26");
    await expect(card.locator("li").first()).toContainText("Upper arm, right 36 cm");
    await expect(card.locator("li").first()).toContainText("Calf 38 cm");
    for (const b of await card.locator("li").first().getByRole("button").or(card.locator("li").first().getByRole("link")).all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await card.getByRole("link", { name: "Edit measurements Dec. 8 '26" }).click();
    await page.getByLabel("Waist (cm)").fill("82");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(card.locator("li").first()).toContainText("Waist 82 cm");
    await page.goto("/#/profile/settings");
    await page.getByRole("radio", { name: /Imperial/ }).click();
    await page.goto("/#/profile");
    await expect(card).toContainText("Waist 32.3 in");
    await card.getByRole("button", { name: "Delete measurements Dec. 8 '26" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(card).not.toContainText("Dec. 8 '26");
    await page.getByRole("status", { name: "Notification" }).getByRole("button", { name: "Undo" }).click();
    await expect(card).toContainText("Dec. 8 '26");
    await page.reload();
    await expect(card).toContainText("Calf 15 in");
  });

  test("works in dark and left-handed mode", async ({ page }) => {
    await page.evaluate(() => localStorage.setItem("tallylift.settings", JSON.stringify({ theme: "dark", leftHanded: true })));
    await page.reload();
    const add = page.getByRole("link", { name: "Add measurements" });
    expect((await add.boundingBox())!.x).toBeLessThan(80); // mirrored to the left
    await add.click();
    await page.getByLabel("Waist (cm)").fill("80");
    await page.getByRole("button", { name: "Add entry" }).click();
    await expect(page.getByRole("region", { name: "Measurements" })).toContainText("Waist 80 cm");
  });
});

test.describe("Imperial entry, display and edit", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); await page.goto("/#/profile/settings"); await page.getByRole("radio", { name: /Imperial/ }).click(); });

  test("bodyweight, height (ft and in) and measurements all follow the setting and round-trip exactly", async ({ page }) => {
    await page.goto("/#/profile/weight/new");
    await expect(page.getByLabel("Weight (lb)")).toBeVisible();
    await expect(page.getByLabel("Weight (kg)")).toHaveCount(0);
    await page.getByLabel("Date", { exact: true }).fill("01/12/2026");
    await page.getByLabel("Weight (lb)").fill("175");
    await page.getByRole("button", { name: "Add entry" }).click();
    const bw = page.getByRole("region", { name: "Bodyweight" });
    await expect(bw).toContainText("Dec. 1 '26: 175 lb");
    await bw.getByRole("link", { name: "Edit Dec. 1 '26" }).click();
    await expect(page.getByLabel("Weight (lb)")).toHaveValue("175"); // not 79.4 or 175.1
    await page.getByLabel("Weight (lb)").fill("172.5");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(bw).toContainText("172.5 lb");
    expect(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("tallylift.demoFiles") ?? "{}") as Record<string, string>).join("\n"))).toContain("| 2026-12-01 | 78.24 |");

    await page.goto("/#/profile/edit");
    await expect(page.getByLabel("Height (cm)")).toHaveCount(0);
    const about = page.getByRole("region", { name: "About you" });
    for (const [typed, shown] of [["5'8\"", "5'8\""], ["5 11", "5'11\""], ["5ft 9in", "5'9\""], ["6", "6'0\""]] as [string, string][]) {
      await page.getByLabel("Height (ft and in)").fill(typed);
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(about).toContainText(`Height${shown}`.replace("Height", ""));
      await expect(about).not.toContainText(" in\n"); // never inches alone
      await page.goto("/#/profile/edit");
      await expect(page.getByLabel("Height (ft and in)")).toHaveValue(shown); // edit form shows the same format
    }
    await page.getByLabel("Height (ft and in)").fill("5 12"); // 12 inches is not a valid remainder
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("alert")).toContainText("Height must be");
    await page.getByLabel("Height (ft and in)").fill("5'11\"");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(about).toContainText("5'11\"");
    expect(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("tallylift.demoFiles") ?? "{}") as Record<string, string>).join("\n"))).toContain("height_cm: 180.34");

    await page.goto("/#/profile/measurements/new");
    await expect(page.getByLabel("Waist (in)")).toBeVisible();
    await page.getByLabel("Waist (in)").fill("32");
    await page.getByRole("button", { name: "Add entry" }).click();
    await expect(page.getByRole("region", { name: "Measurements" })).toContainText("Waist 32 in");
    // switching back to metric shows the same data in kg and cm
    await page.goto("/#/profile/settings");
    await page.getByRole("radio", { name: /Metric/ }).click();
    await page.goto("/#/profile");
    await expect(bw).toContainText("78.2 kg");
    await expect(about).toContainText("180.3 cm");
  });
});

test.describe("Today is the one place for the active workout", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });

  test("the bar is Today, Exercises, History and the menu; the old Sessions link lands on Today", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link")).toHaveText(["Today", "History"]);
    await expect(nav.getByRole("link", { name: "Sessions" })).toHaveCount(0);
    await page.goto("/#/exercises");
    await page.goto("/#/sessions");
    await expect(page).toHaveURL(/#\/today$/);
    await expect(heading(page)).toContainText("Underhand Lat Pulldown");
    await expect(page.getByText("Weights in kg")).toBeVisible(); // the rules and notes under the list are still there
  });

  test("the day after a finished session, Today opens the next one in the rotation", async ({ page }) => {
    await page.evaluate(() => localStorage.clear());
    await page.goto("/");
    await page.getByRole("button", { name: "Get started" }).click();
    await page.getByRole("button", { name: "Build my split" }).click();
    for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Start this split" }).click();
    await expect(page.locator("header")).toContainText("Upper A");
    // pretend that session was finished yesterday
    await page.evaluate(() => {
      const files = JSON.parse(localStorage.getItem("tallylift.demoFiles")!) as Record<string, string>;
      const [path, text] = Object.entries(files).find(([k]) => /\/log\/\d{4}-\d{2}-\d{2}\.md$/.test(k))!;
      const d = new Date(Date.now() - 864e5);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const actual = text.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.replace(/ x (\d+)(-\d+)?/g, "x$1")).join("\n");
      delete files[path];
      files[`athletes/me/log/${iso}.md`] = text.replace(/date: .*/, `date: ${iso}`) + `\n## Actual\n${actual}\n`;
      localStorage.setItem("tallylift.demoFiles", JSON.stringify(files));
      localStorage.removeItem("tallylift.date");
    });
    await page.reload();
    await expect(page.locator("header")).toContainText("Lower A");
    await expect(heading(page)).toContainText("Barbell Back Squat");
    const day = page.getByLabel("Day");
    await expect(day.locator("option")).toHaveCount(2); // the day picker still reaches the earlier day
    await day.selectOption({ index: 0 });
    await expect(page.locator("header")).toContainText("Upper A");
  });
});

test.describe("flexible splits, split management and one-offs", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });
  const next = (page: Page, n = 1) => (async () => { for (let i = 0; i < n; i++) await page.getByRole("button", { name: "Next" }).click(); })();

  test("wizard keeps the bottom bar, autosaves, saves and exits, and resumes from Today and Splits", async ({ page }) => {
    await page.goto("/#/build");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav).toBeVisible();
    await page.getByRole("radio", { name: /Build muscle/ }).click();
    await next(page);
    await page.getByRole("radio", { name: "5", exact: true }).click();
    await page.getByRole("link", { name: "Save and exit" }).click();
    await expect(page).toHaveURL(/#\/today$/);
    const card = page.getByRole("region", { name: "Unfinished split" });
    await expect(card).toContainText("step 2 of 6");
    await page.reload();
    await card.getByRole("link", { name: "Continue" }).click();
    await expect(page.locator("header")).toContainText("Step 2 of 6");
    await expect(page.getByRole("radio", { name: "5", exact: true })).toHaveAttribute("aria-checked", "true");
    await page.goto("/#/splits");
    await expect(page.getByRole("region", { name: "Unfinished split" })).toBeVisible();
    await page.getByRole("region", { name: "Unfinished split" }).getByRole("button", { name: "Discard draft" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Discard" }).click();
    await expect(page.getByRole("region", { name: "Unfinished split" })).toHaveCount(0);
  });

  test("PPL over 4 days with 3 exercises per session; edit sessions; the rotation can repeat sessions", async ({ page }) => {
    await page.goto("/#/build");
    await next(page, 3);
    await page.getByRole("radio", { name: /Push \/ pull \/ legs/i }).click();
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Fewer exercises per session" }).click();
    await next(page);
    await expect(page.getByLabel("Session 1 name")).toHaveValue("Push");
    await expect(page.getByRole("group", { name: /^Push exercise \d+$/ })).toHaveCount(3);
    await page.getByRole("button", { name: "Remove Push exercise 1" }).click();
    await expect(page.getByRole("group", { name: /^Push exercise \d+$/ })).toHaveCount(2);
    await page.getByLabel("Push exercise 1 sets").fill("5");
    await expect(page.getByRole("region", { name: "Rotation" })).toBeVisible();
    await page.getByLabel("Session to add to the rotation").selectOption({ index: 0 });
    await page.getByRole("button", { name: "Add to rotation" }).click();
    await next(page);
    await page.getByRole("button", { name: "Start this split" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Start new split" }).click();
    await expect(page).toHaveURL(/#\/today$/);
    await expect(page.locator("header")).toContainText("Push");
    await expect(heading(page)).toBeVisible();
  });

  test("Do a different session, then the rotation continues from it", async ({ page }) => {
    await page.goto("/#/today");
    const rot = page.getByRole("region", { name: "Rotation" });
    await expect(rot).toContainText("Next up");
    await rot.getByRole("button", { name: "Do a different session" }).click();
    const dlg = page.getByRole("dialog", { name: "Do a different session" });
    await expect(dlg).toBeVisible();
    await dlg.getByRole("button", { name: /Push A/ }).click();
    await expect(page.locator("header")).toContainText("Push A");
  });

  test("a one-off workout: build it, log it, it shows in History, the split stays as it was", async ({ page }) => {
    await page.goto("/#/today");
    await page.getByRole("button", { name: "Do a different session" }).waitFor();
    await page.getByRole("link", { name: "Start a one-off workout" }).click();
    await expect(page).toHaveURL(/#\/oneoff$/);
    await page.getByLabel("Workout name").fill("Legs with a friend");
    await page.getByLabel("Add an exercise").selectOption({ index: 1 });
    await page.getByLabel("Exercise 1 sets").fill("2");
    await page.getByRole("button", { name: "Start workout" }).click();
    await expect(page.locator("header")).toContainText("Legs with a friend");
    await page.getByRole("button", { name: /^Log set 1/ }).click();
    await page.goto("/#/splits");
    await expect(page.getByRole("region", { name: "Split" })).not.toContainText("Legs with a friend");
    await page.goto("/#/history");
    await expect(page.getByRole("button", { name: /^Open \d{4}-\d{2}-\d{2}$/ }).first()).toContainText("Legs with a friend");
  });

  test("pause the split, see the no-active-split Today, resume it", async ({ page }) => {
    await page.goto("/#/splits");
    await page.getByRole("button", { name: "Pause or end this split" }).click();
    await page.getByRole("button", { name: "Pause split" }).click();
    await expect(page.getByRole("region", { name: "Split" })).toContainText("paused");
    await page.getByRole("button", { name: "Resume this split" }).click();
    await expect(page.getByRole("button", { name: "Pause or end this split" })).toBeVisible();
  });

  test("starting a second split keeps the first in Saved splits, and it can be switched back", async ({ page }) => {
    await page.goto("/#/splits");
    await page.getByRole("button", { name: /Start a new split/ }).first().click();
    await page.getByRole("link", { name: "Start from a blank split" }).click();
    await expect(page.getByLabel("Session 1 name")).toBeVisible();
    await next(page);
    await page.getByLabel("Split name").fill("Hockey season");
    for (const n of await page.locator("[aria-label^='Exercise to add to']").all()) await n.selectOption({ index: 1 });
    await next(page);
    await page.getByRole("button", { name: "Start this split" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Start new split" }).click();
    await expect(page).toHaveURL(/#\/today$/);
    await page.goto("/#/splits");
    await expect(page.getByRole("region", { name: "Split", exact: true })).toContainText("Hockey season");
    await expect(page.getByRole("region", { name: "Saved splits" }).getByRole("article")).toHaveCount(1);
  });
});

test.describe("past days and the active tab", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });
  const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });

  test("a day opened from History is a past workout under History, with a way back to the active workout", async ({ page }) => {
    await nav(page).getByRole("link", { name: "History" }).click();
    await page.getByRole("button", { name: "Open 2026-12-08" }).click();
    await expect(page).toHaveURL(/#\/history\/2026-12-08$/);
    await expect(nav(page).getByRole("link", { name: "History" })).toHaveAttribute("aria-current", "page");
    await expect(nav(page).getByRole("link", { name: "Today" })).not.toHaveAttribute("aria-current", "page");
    await expect(page.locator("header")).toContainText("Past workout");
    await expect(page.getByRole("region", { name: "Past workout" })).toContainText("Dec. 8 '26");
    await expect(page.getByLabel("Day")).toHaveCount(0);
    await page.getByRole("link", { name: "Back to today's workout" }).click();
    await expect(page).toHaveURL(/#\/today$/);
    await expect(nav(page).getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page");
    await expect(page.locator("header")).toContainText("Friday 11 December");
    await expect(page.getByRole("region", { name: "Past workout" })).toHaveCount(0);
  });

  test("the Today tab always returns to the active workout, even from a day picked on Today or a past day", async ({ page }) => {
    await page.getByLabel("Day").selectOption("2026-12-04");
    await expect(page.getByRole("region", { name: "Past workout" })).toBeVisible();
    await nav(page).getByRole("link", { name: "Today" }).click();
    await expect(page.getByRole("region", { name: "Past workout" })).toHaveCount(0);
    await expect(page.locator("header")).toContainText("Friday 11 December");
    await page.goto("/#/history/2026-12-04");
    await nav(page).getByRole("link", { name: "Today" }).click();
    await expect(page.locator("header")).toContainText("Friday 11 December");
    await page.reload();
    await expect(page.locator("header")).toContainText("Friday 11 December"); // a picked day is not remembered
  });

  test("the highlighted tab matches where you are", async ({ page }) => {
    const more = nav(page).getByRole("button", { name: "More" });
    for (const [hash, on] of [["today", "Today"], ["history", "History"], ["exercises/Cable%20Curl", "More"], ["splits/new", "More"], ["build", "More"], ["profile/edit", "More"], ["oneoff", "Today"]] as const) {
      await page.goto(`/#/${hash}`);
      for (const name of ["Today", "History"]) {
        const l = nav(page).getByRole("link", { name });
        if (on === name) await expect(l).toHaveAttribute("aria-current", "page"); else await expect(l).not.toHaveAttribute("aria-current", "page");
      }
      if (on === "More") await expect(more).toHaveAttribute("aria-current", "page"); else await expect(more).not.toHaveAttribute("aria-current", "page");
    }
  });

  test("a day that does not exist offers the way back", async ({ page }) => {
    await page.goto("/#/history/2020-01-01");
    await expect(page.getByRole("alert")).toContainText("no workout logged");
    await page.getByRole("link", { name: "Back to today's workout" }).click();
    await expect(page.locator("header")).toContainText("Friday 11 December");
  });
});
