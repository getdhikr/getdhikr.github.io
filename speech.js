import { Session } from "./recognition.ts";
const Engine = window.SpeechRecognition || window.webkitSpeechRecognition;
export const local = !!(
  Engine?.available &&
  Engine.install &&
  "processLocally" in Engine.prototype
);
export const supported = !!Engine;
export const options = (lang) => ({ langs: [lang], processLocally: true });
export const pack = (lang) => Engine.available(options(lang));
export const install = (lang) => Engine.install(options(lang));
export class Listener {
  token = 0;
  active = false;
  stop() {
    this.active = false;
    this.token++;
    clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
    this.stream = this.ctx = null;
    try {
      this.engine?.abort();
    } catch {}
    this.engine = null;
  }
  async start(settings, phrases, accept, status, level) {
    this.stop();
    const id = this.token;
    const current = () => id === this.token;
    const fail = (key) => {
      if (current()) {
        this.stop();
        status(key);
      }
    };
    if (!Engine) return fail("unsupported");
    this.active = true;
    status("wait");
    let retries = 0;
    const begin = () => {
      if (!current()) return;
      try {
        const r = (this.engine = new Engine()),
          session = new Session();
        const valid = () => current() && this.engine === r;
        r.lang = settings.voice;
        if (settings.local) r.processLocally = true;
        r.continuous = true;
        r.interimResults = true;
        r.onstart = () => {
          if (valid()) status("listening");
        };
        r.onresult = (e) => {
          if (!valid()) return;
          retries = 0;
          session.consume(
            e.results,
            phrases,
            () => valid() && accept() && valid(),
          );
          if (valid())
            status(
              "listening",
              settings.transcript
                ? e.results[e.results.length - 1][0].transcript
                : "",
            );
        };
        r.onerror = (e) => {
          if (!valid() || e.error === "no-speech") return;
          fail(
            {
              "not-allowed": "denied",
              "service-not-allowed": "denied",
              "audio-capture": "device",
              network: "network",
            }[e.error] || "unsupported",
          );
        };
        r.onend = () => {
          if (!valid()) return;
          this.engine = null;
          if (++retries > 4) return fail("paused");
          status("retry");
          this.timer = setTimeout(begin, 300 * retries);
        };
        r.start();
      } catch {
        fail("unsupported");
      }
    };
    try {
      if (
        settings.local &&
        (!local || (await pack(settings.voice)) !== "available")
      )
        return fail("unsupported");
      if (!current()) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          noiseSuppression: settings.noise,
          echoCancellation: true,
          autoGainControl: true,
        },
      });
      if (!current()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      stream.getTracks()[0].onended = () => fail("device");
      try {
        const ctx = (this.ctx = new AudioContext()),
          analyser = ctx.createAnalyser();
        ctx.createMediaStreamSource(stream).connect(analyser);
        analyser.fftSize = 512;
        const samples = new Float32Array(512);
        const meter = () => {
          if (!current()) return;
          analyser.getFloatTimeDomainData(samples);
          level(
            Math.min(
              1,
              Math.sqrt(samples.reduce((n, x) => n + x * x, 0) / 512) * 9,
            ),
          );
          this.frame = requestAnimationFrame(meter);
        };
        meter();
      } catch {
        /* Meter is optional */
      }
      begin();
    } catch (e) {
      fail(e.name === "NotAllowedError" ? "denied" : "device");
    }
  }
}
