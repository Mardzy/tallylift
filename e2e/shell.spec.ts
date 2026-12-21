import { expect, test, type Page } from "@playwright/test";
import { more, heading, appHooks } from "./helpers";

// Silo: App shell and navigation. Run alone with `pnpm e2e --grep @shell`.
appHooks();

test.describe("App shell and navigation", { tag: "@shell" }, () => {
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
      for (const name of ["Train", "Results"]) {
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
      await nav.getByRole("link", { name: "Results" }).click();
      await expect(page.getByRole("button", { name: "Open 2026-12-08" })).toBeVisible();
      await page.getByRole("button", { name: "Open 2026-12-08" }).click(); // opens that day as a past workout, under Results
      await expect(page.locator("header")).toContainText("Tuesday 8 December");
      await expect(nav.getByRole("link", { name: "Results" })).toHaveAttribute("aria-current", "page");
      await more(page, /^Profile/);
      await expect(page.getByRole("region", { name: "Measurements" })).toBeVisible();
      await more(page, /^Settings/);
      await expect(page.getByRole("region", { name: "Data folder" })).toBeVisible();
      await page.goBack();
      await page.goBack();
      await expect(page.getByRole("region", { name: "Past workout" })).toBeVisible(); // back through the opened past day
      await expect(nav.getByRole("link", { name: "Results" })).toHaveAttribute("aria-current", "page");
    });

    test("deep links open the right screen, and the toast shows at the top of the screen", async ({ page }) => {
      await page.goto("/#/splits");
      await expect(page.locator("header")).toContainText("Splits");
      await page.goto("/#/profile/quick-add");
      await expect(page.getByRole("button", { name: "Save set" })).toBeVisible();
      await page.goto("/#/exercises/new");
      await page.getByLabel("Name", { exact: true }).fill("Toast Check");
      await page.getByRole("button", { name: "Add exercise" }).click();
      const toast = (await page.getByRole("status", { name: "Notification" }).boundingBox())!;
      expect(toast.y).toBeLessThan(page.viewportSize()!.height / 4);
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

  test.describe("route table", () => {
    const enc = encodeURIComponent;
    // Every row of src/routes.tsx: the hash, text its header shows, and the tab that stays highlighted.
    const ROUTES: [hash: string, header: string | RegExp, tab: "Train" | "Results" | "More"][] = [
      ["today", "Friday 11 December", "Train"],
      ["oneoff", "Log a workout", "Train"],
      ["history", "Results", "Results"],
      ["history/2026-12-08", "Tuesday 8 December", "Results"],
      ["history/review/2026-W50", "1 Dec – 10 Dec 2026", "Results"],
      ["splits", "Splits", "More"],
      ["splits/~edit", "Edit split", "More"],
      ["splits/new", "Add session", "More"],
      [`splits/${enc("Pull A")}`, "2 exercises", "More"],
      [`splits/${enc("Pull A")}/edit`, "Edit session", "More"],
      [`splits/${enc("Pull A")}/slot/0-0`, "Edit exercise", "More"],
      ["build", "Step 1 of 4", "More"],
      ["splits/~popular", "Popular workout splits", "More"],
      ["exercises", "Exercises", "More"],
      ["exercises/new", "Add exercise", "More"],
      [`exercises/${enc("Underhand Lat Pulldown")}`, "machine", "More"],
      [`exercises/${enc("Underhand Lat Pulldown")}/edit`, "Edit exercise", "More"],
      ["profile", "Profile", "More"],
      ["profile/edit", "Edit profile", "More"],
      ["profile/weight/new", "Add bodyweight", "More"],
      ["profile/measurements/new", "Add measurements", "More"],
      ["profile/settings", "Settings", "More"],
      ["profile/quick-add", "Quick add", "More"],
      ["more/about", "About", "More"],
    ];
    const current = (page: Page) => page.getByRole("navigation", { name: "Main" }).locator("[aria-current=page]");

    test("every route opens its screen with the right tab highlighted", async ({ page }) => {
      for (const [hash, header, tab] of ROUTES) {
        await page.goto(`/#/${hash}`);
        await expect(page.locator("header").first(), hash).toContainText(header);
        await expect(page).toHaveURL(new RegExp(`#/${hash.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
        await expect(current(page), hash).toHaveCount(1);
        await expect(current(page), hash).toHaveAccessibleName(tab);
      }
    });

    test("old and unknown links redirect to Train, and leave no history entry behind", async ({ page }) => {
      await page.goto("/#/history");
      for (const old of ["sessions", "sessions/Pull%20A", "nope", "today/extra", "history/2026-12-08/extra", ""]) {
        await page.goto(`/#/${old}`);
        await expect(page, old).toHaveURL(/#\/today$/);
        await expect(page.locator("header").first()).toContainText("Friday 11 December");
        await expect(current(page)).toHaveAccessibleName("Train");
      }
      await page.evaluate(() => { location.hash = "#/history"; });
      await expect(current(page)).toHaveAccessibleName("Results");
      await page.evaluate(() => { location.hash = "#/sessions"; }); // an in-app link to an old route
      await expect(page).toHaveURL(/#\/today$/);
      await page.goBack(); // the redirect replaced #/sessions, so back lands on Results, not the old link
      await expect(page).toHaveURL(/#\/history$/);
      await expect(current(page)).toHaveAccessibleName("Results");
    });

    test("back and forward walk through tabs and menu screens, moving the highlight", async ({ page }) => {
      const nav = page.getByRole("navigation", { name: "Main" });
      await nav.getByRole("link", { name: "Results" }).click();
      await more(page, /^Splits/);
      await page.getByRole("link", { name: "Open Pull A" }).click();
      await expect(page.locator("header").first()).toContainText("2 exercises");
      await page.goBack();
      await expect(page.locator("header").first()).toContainText("Splits");
      await expect(current(page)).toHaveAccessibleName("More");
      await page.goBack();
      await expect(page.locator("header").first()).toContainText("Results");
      await expect(current(page)).toHaveAccessibleName("Results");
      await page.goBack();
      await expect(current(page)).toHaveAccessibleName("Train");
      await page.goForward();
      await expect(current(page)).toHaveAccessibleName("Results");
    });

    test("an open menu closes when back is pressed to another screen", async ({ page }) => {
      await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Results" }).click();
      await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "More" }).click();
      await expect(page.getByRole("dialog", { name: "More" })).toBeVisible();
      await page.goBack();
      await expect(page.getByRole("dialog", { name: "More" })).toBeHidden();
      await expect(current(page)).toHaveAccessibleName("Train");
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
      await expect(menu.getByRole("link")).toHaveText([/^Profile/, /^Quick add/, /^Splits/, /^Exercises/, /^AI coach/, /^About and credits/, /^Settings/]); // Profile first, Settings last
      for (const name of [/^Splits/, /^Exercises/, /^Profile/, /^Settings/, /^Quick add/, /^AI coach/, /^About and credits/]) {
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
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await nav(page).getByRole("button", { name: "More" }).click();
      await expect(page.getByRole("dialog", { name: "More" }).getByRole("link", { name: /^Settings/ })).toBeVisible();
    });
  });

  test.describe("Add buttons are icons beside the intro text", () => {
    test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); });
    const check = async (page: Page, name: string, side: "right" | "left") => {
      const add = page.getByRole("link", { name, exact: true });
      const b = (await add.boundingBox())!;
      expect(b.width).toBeGreaterThanOrEqual(48);
      expect(b.height).toBeGreaterThanOrEqual(48);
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

  test.describe("feature flags", () => {
    const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
    test("a flagged route and its menu entry stay hidden until the flag is turned on in Settings > Feature flags", async ({ page }) => {
      await page.goto("/#/more/flag-example");
      await expect(page.locator("header")).not.toContainText("Flag example"); // off by default: the link falls through
      await nav(page).getByRole("button", { name: "More" }).click();
      await expect(page.getByRole("dialog", { name: "More" }).getByRole("link", { name: /^Flag example/ })).toHaveCount(0);
      await page.keyboard.press("Escape");

      await page.goto("/#/profile/settings/developer");
      await expect(page.locator("header")).toContainText("Feature flags");
      await page.getByRole("switch", { name: "flagExample" }).click();
      await more(page, /^Flag example/);
      await expect(page.getByText("This screen is behind the flagExample feature flag")).toBeVisible();

      await page.reload(); // the choice is kept on the device
      await expect(page.getByText("This screen is behind the flagExample feature flag")).toBeVisible();
      await page.goto("/#/profile/settings/developer");
      await page.getByRole("button", { name: "Reset all to defaults" }).click();
      await page.goto("/#/more/flag-example");
      await expect(page.locator("header")).not.toContainText("Flag example");
    });

    test("e2e can turn a flag on before the app loads", async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("tallylift.flags", JSON.stringify({ state: { overrides: { flagExample: true } }, version: 1 })));
      await page.goto("/#/more/flag-example");
      await page.reload(); // a hash change alone doesn't reload the page, so the init script needs a reload
      await expect(page.locator("header")).toContainText("Flag example");
    });
  });

  test.describe("UI gallery", () => {
    test("Segmented: real arrow keys select and focus together, wrapping, and Tab reaches the chosen option only", async ({ page }) => {
      await page.goto("/#/profile/settings/developer/gallery");
      const group = page.getByRole("radiogroup", { name: "Theme" });
      const light = group.getByRole("radio", { name: "Light" });
      const dark = group.getByRole("radio", { name: "Dark" });
      const system = group.getByRole("radio", { name: "Match system" });
      await light.focus();
      await page.keyboard.press("ArrowRight");
      await expect(dark).toBeFocused();
      await expect(dark).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press("ArrowDown");
      await expect(system).toBeFocused();
      await expect(system).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press("ArrowRight"); // wraps to the first
      await expect(light).toBeFocused();
      await expect(light).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press("ArrowLeft"); // and back to the last
      await expect(system).toBeFocused();
      await expect(system).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press("ArrowUp");
      await expect(dark).toBeFocused();
      await expect(dark).toHaveAttribute("aria-checked", "true");
      await expect(light).toHaveAttribute("tabindex", "-1");
      await expect(dark).toHaveAttribute("tabindex", "0");
    });
  });
});
