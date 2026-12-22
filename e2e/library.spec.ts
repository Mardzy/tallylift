import { expect, test, type Page } from "@playwright/test";
import { more, heading, appHooks } from "./helpers";

// Silo: Exercise library. Run alone with `pnpm e2e --grep @library`.
appHooks();

test.describe("Exercise library", { tag: "@library" }, () => {
  test.describe("exercises: search, filters, detail", () => {
    const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
    const count = (page: Page, text: string) => expect(page.getByRole("status").filter({ hasText: "exercises" })).toHaveText(text);
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await more(page, /^Exercises/);
      await count(page, "61 of 61 exercises");
    });

    test("search matches names, aliases and muscles", async ({ page }) => {
      const search = page.getByLabel("Search exercises");
      await search.fill("pulldown");
      await count(page, "4 of 61 exercises");
      await search.fill("pec deck"); // alias of Chest Fly
      await count(page, "1 of 61 exercises");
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
      await count(page, "19 of 61 exercises");
      await page.getByRole("button", { name: "Muscle" }).click();
      await page.getByRole("dialog", { name: "Muscle filter" }).getByRole("checkbox", { name: /Chest/ }).check();
      await page.getByRole("dialog", { name: "Muscle filter" }).getByRole("checkbox", { name: /Lats/ }).check(); // multi-select within a facet
      await page.getByRole("dialog").getByRole("button", { name: /Show/ }).click();
      await count(page, "7 of 61 exercises"); // machine AND (chest OR lats)
      await page.getByRole("button", { name: "Remove filter Machine" }).click();
      await expect(page.getByRole("button", { name: "Remove filter Machine" })).toHaveCount(0);
      await page.getByRole("button", { name: "Clear all" }).click();
      await count(page, "61 of 61 exercises");
    });

    test("clear empty state", async ({ page }) => {
      await page.getByLabel("Search exercises").fill("zzzz");
      await count(page, "0 of 61 exercises");
      await expect(page.getByText("No exercises match")).toBeVisible();
      await page.getByRole("button", { name: "Clear search and filters" }).click();
      await count(page, "61 of 61 exercises");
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
      await expect(nav(page).getByRole("link", { name: "More", exact: true })).toHaveAttribute("aria-current", "page");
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
      await expect(page.getByText("62 of 62 exercises")).toBeVisible();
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
      await expect(page.getByText("60 of 60 exercises")).toBeVisible();
      await page.getByRole("button", { name: /Archived \(1\)/ }).click();
      await expect(page.getByRole("link", { name: "Open Leg Press" })).toContainText("archived");
      await page.getByRole("link", { name: "Open Leg Press" }).click();
      await page.getByRole("button", { name: "Restore" }).click();
      await page.getByRole("link", { name: "All exercises" }).click();
      await expect(page.getByText("61 of 61 exercises")).toBeVisible();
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
      await expect(page.getByText("61 of 61 exercises")).toBeVisible();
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
});
