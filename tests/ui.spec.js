import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => console.error(e));
  await page.goto("/");
});
test("manual, undo, offline", async ({ page, context }) => {
  await page.click("#tap");
  await page.click("#tap");
  await page.click("#undo");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#count")).toHaveText("1");
  await page.click("#tap");
  await expect(page.locator("#count")).toHaveText("2");
});
test("legacy migration only once", async ({ page }) => {
  await page.evaluate(() => {
    localStorage.removeItem("getdhikr-v2");
    localStorage.setItem(
      "zikirmatik",
      JSON.stringify({ lang: "tr", i: 5, counts: { 0: 24, 5: 81 }, goal: 99 }),
    );
  });
  await page.reload();
  await expect(page.locator("#count")).toHaveText("81");
  await page.click("#tap");
  await page.reload();
  await expect(page.locator("#count")).toHaveText("82");
});
test("layout, language and accessibility", async ({ page }) => {
  await page.screenshot({ path: test.info().outputPath("dhikr-mobile.png") });
  const errors = (await new AxeBuilder({ page }).analyze()).violations;
  expect(errors.map((x) => x.id)).toEqual([]);
  await page.click("#language");
  await page
    .locator("[data-term]")
    .filter({ hasText: "العربية" })
    .first()
    .click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  for (const width of [320, 360, 430, 768, 1920]) {
    await page.setViewportSize({ width, height: 750 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});
test("mock mic, automatic sequence boundaries, abort", async ({ page }) => {
  await page.addInitScript(() => {
    window.Worker = class {
      constructor() {
        window.rec = this;
      }
      terminate() {
        window.aborted = true;
      }
    };
    navigator.mediaDevices.getUserMedia = async () => ({
      getTracks: () => [
        {
          stop() {
            window.released = true;
          },
        },
      ],
    });
    window.say = (text) => window.rec.onmessage({ data: { text } });
  });
  await page.reload();
  await page.click("#pick");
  await page.getByText("Sıralamalar").click();
  await page.getByText(/Namaz sonrası/).click();
  await page.click("#mic");
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.waitForFunction(() => window.rec);
  await page.evaluate(() =>
    window.say("سبحان الله ".repeat(33) + "الحمد لله الحمد لله"),
  );
  await expect(page.locator("#count")).toHaveText("2");
  await page.click("#mic");
  await page.evaluate(() => window.say("الحمد لله"));
  await expect(page.locator("#count")).toHaveText("2");
  expect(await page.evaluate(() => window.released)).toBe(true);
});
test("create, favorite, select, goal and history", async ({ page }) => {
  await page.click("#pick");
  await page.getByText("Ekle", { exact: true }).click();
  await page.fill("[name=f0]", "Test");
  await page.click("dialog .primary");
  await page.locator(".item [aria-label=Favoriler]").click();
  await page.locator(".item").getByText("Test").click();
  await page.click("#goal");
  await page.getByText("7", { exact: true }).click();
  await page.click("#tap");
  await page.getByText("Geçmiş", { exact: true }).click();
  await expect(page.locator("#content")).toContainText("Test · 1");
});
test("hundredfold dhikrs are grouped and set the goal to 100", async ({
  page,
}) => {
  const open = async () => {
    await page.click("#pick");
    await page.locator("#content select").selectOption("hundred");
  };
  await open();
  await expect(page.locator(".item")).toHaveCount(13);
  await page.locator(".item").getByText("Ya Vedud").click();
  await expect(page.locator("#pick")).toContainText("Ya Vedud");
  await expect(page.locator("#arabic")).toHaveText("يَا وَدُودُ");
  await expect(page.locator("#goal")).toContainText("100");
  await page.click("#goal");
  await page.getByText("7", { exact: true }).click();
  await open();
  await page.locator(".item").nth(4).locator("button").first().click();
  await expect(page.locator("#goal")).toContainText("100");
});
test("removed names are hidden but keep their saved history", async ({
  page,
}) => {
  await page.evaluate(() => {
    const key = "getdhikr-v2";
    const state = JSON.parse(localStorage.getItem(key));
    Object.assign(state, {
      i: 15,
      counts: { 15: 4 },
      favorites: [15, 17, 3],
      lists: [{ name: "Eski", steps: [[15, 9]] }],
    });
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.reload();
  await expect(page.locator("#count")).toHaveText("4");
  await page.click("#pick");
  const items = page.locator(".item");
  const removedNames =
    /Ar-Rahman|Ar-Rahim|Al-Malik|Al-Quddus|As-Salam|Al-Khaliq/;
  await expect(items.filter({ hasText: removedNames })).toHaveCount(0);
  await expect(items.filter({ hasText: /Ya Kerim|Ya Halim/ })).toHaveCount(2);
  await expect(items.filter({ hasText: "Şükran lillah" })).toHaveCount(1);
  await page.getByText("Favoriler", { exact: true }).click();
  await expect(items).toHaveCount(1);
  await page.locator("#content select").selectOption("namesOfAllah");
  await expect(items).toHaveCount(2);
  await page.getByText("Sıralamalar").click();
  await page.locator("[aria-label=Düzenle]").click();
  await expect(page.locator("#content select option:checked")).toHaveText(
    "Ar-Rahman",
  );
  await page.click("#close");
  await page.click("#pick");
  await items.getByText("Ya Halim").click();
  await expect(page.locator("#arabic")).toHaveText("يَا حَلِيمُ");
  await page.click("#tap");
  await expect(page.locator("#count")).toHaveText("1");
});
test("permission denied leaves the counter functional", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("blocked", "NotAllowedError"));
  });
  await page.reload();
  await page.click("#mic");
  await expect(page.locator("dialog")).not.toBeVisible();
  await expect(page.locator("#status")).toContainText("mikrofon izni");
  await page.click("#tap");
  await expect(page.locator("#count")).toHaveText("1");
});
test("test mode does not change totals, no microphone restart after stop", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.Worker = class {
      constructor() {
        window.rec = this;
      }
      terminate() {
        window.aborted = true;
      }
    };
    navigator.mediaDevices.getUserMedia = async () => ({
      getTracks: () => [
        {
          stop() {
            window.released = true;
          },
        },
      ],
    });
    window.say = (text) => window.rec.onmessage({ data: { text } });
  });
  await page.reload();
  await page.locator("nav button").last().click();
  await page.getByText("Mikrofon testi", { exact: true }).click();
  await page.click("dialog .primary");
  await page.waitForFunction(() => window.rec);
  await page.evaluate(() => window.say("سبحان الله ".repeat(3)));
  await expect(page.locator("#testResult")).toContainText("3 / 3");
  expect(await page.evaluate(() => window.aborted)).toBe(true);
  await page.click("#close");
  await expect(page.locator("#count")).toHaveText("0");
});
test("JSON backup, reset and restore", async ({ page }) => {
  await page.click("#tap");
  const settings = page.locator("nav button").last();
  await settings.click();
  const downloading = page.waitForEvent("download");
  await page.getByText("Yedekle", { exact: true }).click();
  const file = await (await downloading).path();
  page.on("dialog", (d) => d.accept());
  await page.getByText("Tüm verileri sil", { exact: true }).click();
  await expect(page.locator("#count")).toHaveText("0");
  await settings.click();
  await page.locator("[type=file]").setInputFiles(file);
  await expect(page.locator("#count")).toHaveText("1");
});
test("beads and numerals advance the same count, and undo restores the strand", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator("#strand i:visible")).toHaveCount(33);
  await page.click("#beads");
  await page.click("#count");
  await expect(page.locator("#count")).toHaveText("2");
  await expect(page.locator("#strand .passed")).toHaveCount(2);
  await page.click("#undo");
  await expect(page.locator("#strand .passed")).toHaveCount(1);
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.click("#focus");
  await expect(page.locator("#panorama")).toBeHidden();
  await page.click("#tap");
  await expect(page.locator("#count")).toHaveText("2");
});
test("theme shortcut keeps the count and remembers the setting", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.click("#count");
  await expect(page.locator(".goalProgress")).toHaveText("%3");
  await page.click("#themeSwitch");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("#themeSwitch")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("#count")).toHaveText("1");
  await page.click("#themeSwitch");
  await expect(page.locator("html")).toHaveClass(/light/);
});
