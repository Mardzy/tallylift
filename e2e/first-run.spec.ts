import { expect, test, type Page } from "@playwright/test";
import { startSample, appHooks } from "./helpers";

// Silo: First run and wizard. Run alone with `pnpm e2e --grep @first-run`.
appHooks();

test.describe("First run and wizard", { tag: "@first-run" }, () => {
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

    test("not sure yet: full body with 18 different exercises, swap one, land on Train with the first session ready", async ({ page }) => {
      await page.getByRole("button", { name: "Get started" }).click();
      await page.getByRole("button", { name: "Build my split" }).click();
      await expect(page.getByText(/new or returning|experience|days per week/i)).toHaveCount(0);
      await page.getByRole("radio", { name: /not sure yet/ }).click();
      await expect(page.locator("header")).toContainText("Step 1 of 3");
      await page.getByRole("button", { name: "Next" }).click();
      const picks = page.getByLabel(/^Full body [ABC] exercise \d+ name$/);
      await expect(picks).toHaveCount(18);
      expect(new Set(await picks.evaluateAll((l) => l.map((x) => (x as HTMLSelectElement).value))).size).toBe(18);
      await page.getByLabel("Full body A exercise 2 name").selectOption({ label: "Barbell Bench Press" });
      await page.getByRole("button", { name: "Next" }).click();
      await expect(page.getByRole("region", { name: "Sets per round" })).toContainText("chest");
      await expect(page.getByRole("region", { name: "Notes" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await page.getByRole("button", { name: "Start this split" }).click();
      await expect(page.locator("header")).toContainText("Full body A");
      await expect(page.locator("h3").first()).toContainText("Leg Press");
      await page.goto("/#/splits");
      await expect(page.getByRole("region", { name: "Split" })).toContainText("Full body A → Full body B → Full body C");
    });

    test("wizard header stays on one line, each step opens at its top, and discarding asks first", async ({ page }) => {
      await page.getByRole("button", { name: "Get started" }).click();
      await page.getByRole("button", { name: "Build my split" }).click();
      const header = (await page.locator("header").boundingBox())!;
      expect(header.height).toBeLessThan(72); // title and the step on one line
      await expect(page.locator("header").getByRole("link", { name: "Save and exit" })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Save and exit" })).toBeVisible();
      await page.getByRole("radio", { name: /not sure yet/ }).click();
      await page.getByRole("button", { name: "Next" }).click();
      await expect(page.locator("header")).toContainText("Step 2 of 3"); // the long session editor
      await page.getByRole("button", { name: "Next" }).click();
      await expect(page.locator("header")).toContainText("Step 3 of 3");
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
      await page.getByRole("button", { name: "Discard draft" }).click();
      const dlg = page.getByRole("alertdialog", { name: "Discard this draft?" });
      await dlg.getByRole("button", { name: "Cancel" }).click();
      await expect(page.locator("header")).toContainText("Step 3 of 3"); // nothing lost
      await page.getByRole("button", { name: "Discard draft" }).click();
      await dlg.getByRole("button", { name: "Discard" }).click();
      await expect(page).toHaveURL(/#\/today$/);
      await expect(page.getByRole("region", { name: "Unfinished split" })).toHaveCount(0);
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
        await page.getByRole("radio", { name: /I know how I want to train/ }).click();
        for (let i = 0; i < 2; i++) {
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
      await page.getByRole("radio", { name: /not sure yet/ }).click();
      for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Next" }).click();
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
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Train" }).click();
      await expect(page.getByRole("region", { name: "About you" })).toHaveCount(0);
    });

    test("empty start: Today points to the next step; sample data shows no first-run hints", async ({ page }) => {
      await page.getByRole("button", { name: "Get started" }).click();
      await page.getByRole("button", { name: "Start empty" }).click();
      await expect(page.getByText("Nothing planned yet")).toBeVisible();
      await expect(page.getByRole("link")).toHaveText([/^Build my split$/, /^Start a one-off workout$/, /^Train$/, /^Results$/]); // two next steps, not four that overlap
      await page.getByRole("link", { name: "Start a one-off workout" }).click();
      await expect(page.locator("header")).toContainText("One-off workout");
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
});
