import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const sequence = JSON.parse(
  gunzipSync(
    readFileSync(new URL("./fixtures/speech.json.gz", import.meta.url)),
  ),
);
for (const portable of [false, true]) {
  test(
    (portable ? "standalone" : "web") +
      " voice input learns three repetitions, rejects unrelated speech and counts two",
    async ({ page }) => {
      test.setTimeout(55000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.addInitScript(() => {
        window.SpeechRecognition = window.webkitSpeechRecognition = undefined;
        navigator.mediaDevices.getUserMedia = async () => {
          const ctx = (window.inputCtx = new AudioContext());
          await ctx.resume();
          const mic = (window.micInput = ctx.createMediaStreamDestination());
          window.track = mic.stream.getAudioTracks()[0];
          return mic.stream;
        };
      });
      if (portable) {
        await page.context().setOffline(true);
        await page.goto(pathToFileURL(resolve("dist/GetDhikr.html")).href);
      } else {
        await page.goto("/");
        await page.getByText("Atla", { exact: true }).click();
        await page.click("#mic");
      }
      await expect(page.locator("#heading")).toHaveText("Sesimi öğret");
      await page.click("dialog .primary");
      await expect(page.locator("#status")).toContainText("0 / 3");
      await page.evaluate((segments) => {
        const ctx = window.inputCtx;
        let start = ctx.currentTime + 0.3;
        for (const segment of segments) {
          const samples = new Int16Array(
            Uint8Array.from(atob(segment), (c) => c.charCodeAt(0)).buffer,
          );
          const data = ctx.createBuffer(1, samples.length, 22050);
          data.copyToChannel(
            Float32Array.from(samples, (x) => x / 32768),
            0,
          );
          const source = ctx.createBufferSource();
          source.buffer = data;
          source.connect(window.micInput);
          source.start(start);
          start += data.duration + 0.6;
        }
      }, sequence);
      await expect(page.locator("#status")).toContainText("Hazır", {
        timeout: 12000,
      });
      await expect(page.locator("#count")).toHaveText("0");
      await expect(page.locator("#status")).toContainText("Eşleşmedi", {
        timeout: 6000,
      });
      await expect(page.locator("#count")).toHaveText("0");
      await expect(page.locator("#count")).toHaveText("2", { timeout: 13000 });
      await page.waitForTimeout(1500);
      await expect(page.locator("#count")).toHaveText("2");
      await page.click("#mic");
      expect(await page.evaluate(() => window.track.readyState)).toBe("ended");
      expect(errors).toEqual([]);
    },
  );
}
test("service failure offers local voice learning", async ({ page }) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        this.onerror({ error: "language-not-supported" });
      }
    };
    navigator.mediaDevices.getUserMedia = async () => ({
      getTracks: () => [{ stop() {} }],
    });
  });
  await page.goto("/");
  await page.getByText("Atla", { exact: true }).click();
  await page.click("#mic");
  await page.click("dialog .primary");
  await page.locator("#status button").click();
  await expect(page.locator("#heading")).toHaveText("Sesimi öğret");
});
test("voice shortcut waits for user gesture", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => {
      window.accessed = true;
      return Promise.reject(new DOMException("blocked", "NotAllowedError"));
    };
  });
  await page.goto("/#voice");
  await expect(page.locator("#heading")).toHaveText("Sesimi öğret");
  expect(await page.evaluate(() => window.accessed)).toBeUndefined();
  await page.click("dialog .primary");
  await expect(page.locator("#status")).toContainText("mikrofon izni");
});
test("4173 voice entry, silent input warning and microphone change", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.enumerateDevices = async () =>
      ["default", "internal"].map((deviceId) => ({
        deviceId,
        kind: "audioinput",
        label: deviceId,
      }));
    navigator.mediaDevices.getUserMedia = async ({ audio }) => {
      window.selected = audio.deviceId?.exact || "default";
      const ctx = new AudioContext();
      await ctx.resume();
      window.testDestination = ctx.createMediaStreamDestination();
      return window.testDestination.stream;
    };
  });
  await page.goto("/voice.html");
  await page.click("dialog .primary");
  await expect(page.locator("#inputInfo small")).toContainText(
    "Ses algılanmıyor",
    { timeout: 8000 },
  );
  await page.selectOption("#inputInfo select", "internal");
  await expect
    .poll(() => page.evaluate(() => window.selected))
    .toBe("internal");
  await expect(page.locator("#count")).toHaveText("0");
  await page.click("#mic");
  await expect(page.locator("#inputInfo")).toHaveCount(0);
});

test("Windows microphone errors give actionable guidance", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "userAgentData", {
      value: { platform: "Windows" },
    });
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("busy", "NotReadableError");
    };
  });
  await page.goto("/voice.html");
  await page.click("dialog .primary");
  await expect(page.locator("#status")).toContainText("Windows");
  await expect(page.locator("#status")).toContainText("diğer uygulamaları");
  await expect(page.locator("#count")).toHaveText("0");
});

test("standalone opens the browser microphone and releases it on stop", async ({
  playwright,
}) => {
  const browser = await playwright.chromium.launch({
    channel: process.env.PW_CHANNEL || undefined,
    executablePath: process.env.CHROME || undefined,
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
    ],
  });
  try {
    const page = await browser.newPage({ locale: "tr-TR" });
    await page.addInitScript(() => {
      const get = navigator.mediaDevices.getUserMedia.bind(
        navigator.mediaDevices,
      );
      navigator.mediaDevices.getUserMedia = async (options) => {
        const stream = await get(options);
        window.track = stream.getAudioTracks()[0];
        return stream;
      };
    });
    await page.goto(pathToFileURL(resolve("dist/GetDhikr.html")).href);
    await page.click("dialog .primary");
    await expect(page.locator("#inputInfo select")).toBeVisible();
    expect(await page.evaluate(() => window.track.readyState)).toBe("live");
    await page.click("#mic");
    expect(await page.evaluate(() => window.track.readyState)).toBe("ended");
  } finally {
    await browser.close();
  }
});
