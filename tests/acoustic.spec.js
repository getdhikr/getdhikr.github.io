import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const sequence = JSON.parse(
  gunzipSync(
    readFileSync(new URL("./fixtures/arabic-16k.json.gz", import.meta.url)),
  ),
);
test("voice shortcut waits for user gesture", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => {
      window.accessed = true;
      return Promise.reject(new DOMException("blocked", "NotAllowedError"));
    };
  });
  await page.goto("/#voice");
  await expect(page.locator("#mic")).toBeFocused();
  await expect(page.locator("dialog")).not.toBeVisible();
  expect(await page.evaluate(() => window.accessed)).toBeUndefined();
  await page.click("#mic");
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
  test.setTimeout(45000);
  await page.goto("/voice.html");
  await page.click("#mic");
  await expect(page.locator("#inputInfo small")).toContainText(
    "Ses algılanmıyor",
    { timeout: 30000 },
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
  test.setTimeout(45000);
  await page.goto("/voice.html");
  await page.click("#mic");
  await expect(page.locator("#status")).toContainText("Windows");
  await expect(page.locator("#status")).toContainText("diğer uygulamaları");
  await expect(page.locator("#count")).toHaveText("0");
});

function play(page, samples) {
  return page.evaluate((segments) => {
    const ctx = window.inputCtx;
    let start = ctx.currentTime + 0.3;
    for (const segment of segments) {
      const samples = new Int16Array(
        Uint8Array.from(atob(segment), (c) => c.charCodeAt(0)).buffer,
      );
      const data = ctx.createBuffer(1, samples.length, 16000);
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
  }, samples);
}

test("NVIDIA matches Arabic speech, skips unrelated speech and restarts offline", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "userAgent", { value: "iPhone" });
    // Keep the test microphone and Web Audio clock at the fixture rate.
    window.AudioContext = class extends AudioContext {
      constructor() {
        super({ sampleRate: 16000 });
      }
    };
    window.SpeechRecognition = class {
      start() {
        throw Error("Native recognition unnecessary");
      }
    };
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = (window.inputCtx = new AudioContext());
      await ctx.resume();
      const mic = (window.micInput = ctx.createMediaStreamDestination());
      window.track = mic.stream.getAudioTracks()[0];
      return mic.stream;
    };
  });
  const uploads = [];
  page.on("request", (r) => {
    if (r.method() !== "GET" || !r.url().startsWith("http://127.0.0.1:4187/"))
      uploads.push(r.url());
  });
  await page.goto("/");
  await page.evaluate(() => {
    const key = "getdhikr-v2";
    localStorage.setItem(
      key,
      JSON.stringify({
        ...JSON.parse(localStorage.getItem(key)),
        i: 1,
        transcript: true,
      }),
    );
  });
  await page.reload();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.click("#mic");
  await expect(page.locator("dialog")).not.toBeVisible();
  const status = page.locator("#status");
  await expect(status).not.toContainText(/NVIDIA|FastConformer|ONNX/i);
  await expect(status).toContainText("Dinleniyor", { timeout: 45000 });
  await play(page, [sequence[0]]);
  await page.waitForTimeout(3000);
  await expect(page.locator("#count")).toHaveText("0");
  await play(page, [sequence[1], sequence[1]]);
  await expect(page.locator("#count")).toHaveText("2", { timeout: 20000 });
  await page.waitForTimeout(1000);
  await expect(page.locator("#count")).toHaveText("2");
  await page.click("#mic");
  expect(await page.evaluate(() => window.track.readyState)).toBe("ended");
  expect(uploads).toEqual([]);
  await page.context().setOffline(true);
  await page.reload();
  await page.click("#mic");
  await expect(status).toContainText("Dinleniyor", { timeout: 45000 });
  await play(page, [sequence[1]]);
  await expect(page.locator("#count")).toHaveText("3", { timeout: 12000 });
});

test("missing AI download releases the mic without another recognition engine", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = (window.inputCtx = new AudioContext());
      const mic = (window.micInput = ctx.createMediaStreamDestination());
      window.track = mic.stream.getAudioTracks()[0];
      return mic.stream;
    };
  });
  await page.goto("/#ai");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.click("#mic");
  await expect(page.locator("#status")).toContainText(
    "Sesli sayım başlatılamadı",
  );
  expect(await page.evaluate(() => window.track.readyState)).toBe("ended");
  await expect(page.locator("#count")).toHaveText("0");
  await expect(page.locator("#status button")).toHaveCount(0);
});
test("portable counter offers the web model without opening a microphone", async ({
  page,
}) => {
  await page.goto(pathToFileURL(resolve("dist/GetDhikr.html")).href);
  await page.click("#mic");
  await expect(page.locator("dialog")).toContainText("web sürümünü");
});
