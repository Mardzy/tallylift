import { expect, test, type Page } from "@playwright/test";
import { appHooks } from "./helpers";

// Silo: Results and past days. Run alone with `pnpm e2e --grep @results`.
appHooks();

test.describe("Results and past days", { tag: "@results" }, () => {
  test.describe("past days and the active tab", () => {
    test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });
    const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });

    test("a day opened from Results is a past workout under Results, with a way back to the active workout", async ({ page }) => {
      await nav(page).getByRole("link", { name: "Results" }).click();
      await page.getByRole("button", { name: "Open 2026-12-08" }).click();
      await expect(page).toHaveURL(/#\/history\/2026-12-08$/);
      await expect(nav(page).getByRole("link", { name: "Results" })).toHaveAttribute("aria-current", "page");
      await expect(nav(page).getByRole("link", { name: "Train" })).not.toHaveAttribute("aria-current", "page");
      await expect(page.locator("header")).toContainText("Past workout");
      await expect(page.getByRole("region", { name: "Past workout" })).toContainText("Dec. 8 '26");
      await expect(page.getByLabel("Day")).toHaveCount(0);
      await page.getByRole("link", { name: "Back to today's workout" }).click();
      await expect(page).toHaveURL(/#\/today$/);
      await expect(nav(page).getByRole("link", { name: "Train" })).toHaveAttribute("aria-current", "page");
      await expect(page.locator("header")).toContainText("Friday 11 December");
      await expect(page.getByRole("region", { name: "Past workout" })).toHaveCount(0);
    });

    test("the Today tab always returns to the active workout, even from a day picked on Today or a past day", async ({ page }) => {
      await page.getByLabel("Day").selectOption("2026-12-04");
      await expect(page.getByRole("region", { name: "Past workout" })).toBeVisible();
      await nav(page).getByRole("link", { name: "Train" }).click();
      await expect(page.getByRole("region", { name: "Past workout" })).toHaveCount(0);
      await expect(page.locator("header")).toContainText("Friday 11 December");
      await page.goto("/#/history/2026-12-04");
      await nav(page).getByRole("link", { name: "Train" }).click();
      await expect(page.locator("header")).toContainText("Friday 11 December");
      await page.reload();
      await expect(page.locator("header")).toContainText("Friday 11 December"); // a picked day is not remembered
    });

    test("the highlighted tab matches where you are", async ({ page }) => {
      const more = nav(page).getByRole("button", { name: "More" });
      for (const [hash, on] of [["today", "Train"], ["history", "Results"], ["exercises/Cable%20Curl", "More"], ["splits/new", "More"], ["build", "More"], ["profile/edit", "More"], ["oneoff", "Train"]] as const) {
        await page.goto(`/#/${hash}`);
        for (const name of ["Train", "Results"]) {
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

  test.describe("the list and the review", () => {
    test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });

    test("Results lists the reviews, then every day newest first", async ({ page }) => {
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Results" }).click();
      await expect(page).toHaveURL(/#\/history$/);
      await expect(page.locator("header")).toContainText("Results");
      await expect(page.getByRole("region", { name: "Reviews" }).getByRole("link")).toHaveText(["Week 50, 2026 · Coach review›"]);
      const days = page.getByRole("region", { name: "Days" }).getByRole("button");
      await expect(days).toHaveCount(3);
      await expect(days.nth(0)).toHaveAccessibleName("Open 2026-12-11");
      await expect(days.nth(2)).toHaveAccessibleName("Open 2026-12-04");
      await expect(days.nth(1)).toContainText("done · 2/2");
    });

    test("a review opens from Results, shows the period, lifts and decisions, and goes back", async ({ page }) => {
      await page.goto("/#/history");
      await page.getByRole("link", { name: "Open review 2026-W50" }).click();
      await expect(page).toHaveURL(/#\/history\/review\/2026-W50$/);
      await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Results" })).toHaveAttribute("aria-current", "page");
      const header = page.locator("header");
      await expect(header).toContainText("Review");
      await expect(header).toContainText("2 sessions");
      await expect(header).toContainText("2 exercises");
      await expect(page.getByText(/^Grew:/)).toBeVisible();
      const lifts = page.getByRole("region", { name: "Lifts" });
      await expect(lifts).toBeVisible(); // on a phone too: the session page swaps its sheet for cards, the review keeps it
      await expect(lifts).toContainText("Underhand Lat Pulldown");
      await expect(lifts).toContainText("60 × 10");
      await expect(lifts.getByText("Up")).toHaveCount(2);
      await expect(page.getByText("applied 2026-12-10")).toBeVisible();
      await expect(page.getByText("undecided")).toBeVisible();
      await page.getByText("Full stats report").click();
      await expect(page.getByText("e1RM 80.0 kg")).toBeVisible();
      await page.getByRole("link", { name: "Back to Results" }).click();
      await expect(page).toHaveURL(/#\/history$/);
      await expect(page.getByRole("region", { name: "Days" })).toBeVisible();
    });

    test("a review opened cold (reload) gets the page resets too", async ({ page }) => {
      await page.goto("/#/history/review/2026-W50");
      await page.reload();
      await expect(page.getByRole("region", { name: "Lifts" })).toBeVisible();
      expect(await page.evaluate(() => [getComputedStyle(document.body).margin, getComputedStyle(document.body).boxSizing])).toEqual(["0px", "border-box"]);
    });

    test("a review that does not exist says so and offers the way back", async ({ page }) => {
      await page.goto("/#/history/review/1999-W01");
      await expect(page.getByRole("alert")).toContainText('no review "1999-W01"');
      await page.getByRole("link", { name: "Back to Results" }).click();
      await expect(page).toHaveURL(/#\/history$/);
    });
  });
});
