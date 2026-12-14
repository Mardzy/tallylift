import { expect, test, type Page } from "@playwright/test";
import { more, heading, startSample, clearErrors, appHooks } from "./helpers";

// Silo: Profile, settings and units. Run alone with `pnpm e2e --grep @profile`.
appHooks();

test.describe("Profile, settings and units", { tag: "@profile" }, () => {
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
      await page.getByRole("link", { name: "Train" }).click();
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
      clearErrors(); // the aborted app script is expected here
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
      expect(await x("Train")).toBeLessThan(await x("More"));
      const minusX = async () => (await page.getByRole("button", { name: "Weight (kg) minus" }).boundingBox())!.x;
      const plusX = async () => (await page.getByRole("button", { name: "Weight (kg) plus" }).boundingBox())!.x;
      expect(await minusX()).toBeLessThan(await plusX());
      await more(page, /Settings/);
      await page.getByRole("switch", { name: "Left-handed mode" }).check();
      expect(await x("Train")).toBeGreaterThan(await x("More")); // bar mirrored
      await nav.getByRole("link", { name: "Train" }).click();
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
      expect(await x("Train")).toBeGreaterThan(await x("More")); // persisted
      await page.screenshot({ path: "test-results/left-360.png" });
    });

    test("nothing navigational sits at the top: the header is a plain title band", async ({ page }) => {
      for (const name of ["Train", "Results"]) {
        await page.getByRole("link", { name }).click();
        await expect(page.getByRole("link", { name })).toHaveAttribute("aria-current", "page"); // the screen has switched
        const links = await page.locator("a, header button, header select").evaluateAll((els) => els.filter((e) => !(e.getAttribute("aria-label") ?? "").startsWith("Add ")).map((e) => ({ y: e.getBoundingClientRect().y, h: e.getBoundingClientRect().height })));
        expect(links.filter((l) => l.y + l.h < 150), name).toEqual([]);
      }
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
});
