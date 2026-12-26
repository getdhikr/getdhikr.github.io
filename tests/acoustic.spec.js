import { test, expect } from "@playwright/test";
import { execFileSync, spawnSync } from "node:child_process";

test("missing speech API: learn speech, ignore unrelated words and count two new repetitions", async ({
  page,
}) => {
  test.setTimeout(45000);
  test.skip(spawnSync("espeak", ["--version"]).status !== 0, "Requires espeak");
  const make = (word, speed) =>
    execFileSync("espeak", ["-v", "tr", "-s", String(speed), "--stdout", word])
      .subarray(44)
      .toString("base64");
  const sample = (speed) => make("sübhanallah", speed);
  const sequence = [
    sample(130),
    sample(140),
    sample(120),
    make("merhaba dünya", 130),
    make("elhamdülillah", 130),
    sample(150),
    sample(110),
  ];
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
  await page.goto("/");
  await page.getByText("Atla", { exact: true }).click();
  await page.click("#mic");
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
});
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
