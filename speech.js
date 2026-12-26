import { Session } from "./recognition.ts";
import { Detector, Template } from "./acoustic.js";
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
  templates = new Map();
  inputId = "";
  token = 0;
  active = false;
  stop() {
    this.active = false;
    this.token++;
    clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
    if (this.node) {
      this.node.port.onmessage = null;
      this.node.port.close();
      this.node.disconnect();
      this.node = null;
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
    this.stream = this.ctx = null;
    try {
      this.engine?.abort();
    } catch {}
    this.engine = null;
  }
  async start(settings, phrases, accept, status, level, target) {
    this.stop();
    const id = this.token;
    const current = () => id === this.token;
    const fail = (key) => {
      if (current()) {
        this.stop();
        status(key);
      }
    };
    const pattern = settings.pattern === true;
    if (!window.isSecureContext) return fail("secure");
    if (!navigator.mediaDevices?.getUserMedia) return fail("device");
    if (!pattern && !Engine) return fail("unavailable");
    const audio = pattern ? new AudioContext() : null;
    if (audio) {
      this.ctx = audio;
      audio.resume().catch(() => fail("audioFail"));
    }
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
              "service-not-allowed": "blocked",
              "language-not-supported": "unsupported",
              "audio-capture": "device",
              network: "network",
            }[e.error] || "blocked",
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
        fail("blocked");
      }
    };
    try {
      if (
        !pattern &&
        settings.local &&
        (!local ||
          (await pack(settings.voice).catch(() => "unavailable")) !==
            "available")
      )
        return fail("noPack");
      if (!current()) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(pattern && this.inputId
            ? { deviceId: { exact: this.inputId } }
            : {}),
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
      if (pattern) {
        try {
          const embedded = document.getElementById("frames-source");
          // A data URL also works when a file:// document is offline.
          const moduleURL = embedded
            ? "data:text/javascript;charset=utf-8," +
              encodeURIComponent(embedded.textContent)
            : "/frames.js";
          await audio.audioWorklet.addModule(moduleURL);
          if (!current()) return;
          const node = (this.node = new AudioWorkletNode(
            audio,
            "dhikr-frames",
          ));
          let detector = new Detector(),
            key = target();
          const template = () => {
            if (!this.templates.has(key))
              this.templates.set(key, new Template());
            return this.templates.get(key);
          };
          const prompt = () =>
            status(
              template().ready ? "trained" : "learn",
              template().ready ? "" : template().samples.length + " / 3",
            );
          prompt();
          node.port.onmessage = ({ data }) => {
            if (!current()) return;
            if (key !== target()) {
              key = target();
              detector = new Detector();
              prompt();
            }
            level(
              Math.min(
                1,
                Math.sqrt(data.reduce((a, x) => a + x * x, 0) / data.length) *
                  9,
              ),
            );
            const phrase = detector.push(data, audio.sampleRate);
            if (!phrase) return;
            const result = template().add(phrase);
            if (result === "hit") {
              if (!accept() || !current()) return;
              if (key !== target()) {
                key = target();
                prompt();
                return;
              }
            }
            if (result === "learn") prompt();
            else status(result);
          };
          node.onprocessorerror = () => fail("audioFail");
          audio
            .createMediaStreamSource(stream)
            .connect(node)
            .connect(audio.destination);
          return;
        } catch {
          return fail("audioFail");
        }
      }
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
      if (!current()) return;
      if (
        pattern &&
        this.inputId &&
        ["OverconstrainedError", "NotFoundError"].includes(e.name)
      ) {
        this.inputId = "";
        this.templates.clear();
        return fail("changed");
      }
      fail(
        {
          NotAllowedError: "denied",
          SecurityError: "denied",
          NotReadableError: "busy",
          AbortError: "busy",
        }[e.name] || "device",
      );
    }
  }
}
