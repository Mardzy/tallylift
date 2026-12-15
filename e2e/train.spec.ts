import { expect, test } from "@playwright/test";
import { chip, more, openEx, heading, setRow, appHooks } from "./helpers";

// Silo: Train: log a workout. Run alone with `pnpm e2e --grep @train`.
appHooks();

test.describe("Train: log a workout", { tag: "@train" }, () => {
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

  test.describe("Today is the one place for the active workout", () => {
    test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });

    test("the bar is Train, Results and the menu; the old Sessions link lands on Train", async ({ page }) => {
      const nav = page.getByRole("navigation", { name: "Main" });
      await expect(nav.getByRole("link")).toHaveText(["Train", "Results"]);
      await expect(nav.getByRole("link", { name: "Sessions" })).toHaveCount(0);
      await page.goto("/#/exercises");
      await page.goto("/#/sessions");
      await expect(page).toHaveURL(/#\/today$/);
      await expect(heading(page)).toContainText("Underhand Lat Pulldown");
      await expect(page.getByText("Weights in kg")).toBeVisible(); // the rules and notes under the list are still there
    });

    test("the day after a finished session, Today offers the next one in the rotation and writes it only on a tap", async ({ page }) => {
      await page.evaluate(() => localStorage.clear());
      await page.goto("/");
      await page.getByRole("button", { name: "Get started" }).click();
      await page.getByRole("button", { name: "Build my split" }).click();
      await page.getByRole("radio", { name: /not sure yet/ }).click();
      for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Next" }).click();
      await page.getByRole("button", { name: "Start this split" }).click();
      await expect(page.locator("header")).toContainText("Full body A");
      // pretend that session was finished yesterday
      await page.evaluate(() => {
        const files = JSON.parse(localStorage.getItem("tallylift.demoFiles")!) as Record<string, string>;
        const [path, text] = Object.entries(files).find(([k]) => /\/log\/\d{4}-\d{2}-\d{2}\.md$/.test(k))!;
        const d = new Date(Date.now() - 864e5);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const actual = text.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.replace(/ x (\d+)(-\d+)?/g, "x$1")).join("\n");
        delete files[path];
        files[`athletes/me/log/${iso}.md`] = text.replace(/date: .*/, `date: ${iso}`).replace("status: planned", "status: done") + `\n## Actual\n${actual}\n`;
        localStorage.setItem("tallylift.demoFiles", JSON.stringify(files));
        localStorage.removeItem("tallylift.date");
      });
      await page.reload();
      await expect(page.getByRole("heading", { name: "Up next: Full body B" })).toBeVisible();
      // nothing is written until the tap, so opening the app on a rest day leaves no planned day behind
      const logs = () => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("tallylift.demoFiles")!) as Record<string, string>).filter((k) => k.includes("/log/")).length);
      expect(await logs()).toBe(1);
      await page.getByRole("button", { name: "Start Full body B" }).click();
      await expect(page.locator("header")).toContainText("Full body B");
      expect(await logs()).toBe(2);
      await expect(heading(page)).toContainText("Romanian Deadlift");
      const day = page.getByLabel("Day");
      await expect(day.locator("option")).toHaveCount(2); // the day picker still reaches the earlier day
      await day.selectOption({ index: 0 });
      await expect(page.locator("header")).toContainText("Full body A");
    });
  });
});
