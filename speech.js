import { match } from "./recognition.ts";

export class Listener {
  inputId = "";
  token = 0;
  active = false;
  stop() {
    this.active = false;
    this.token++;
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = null;
    if (this.node) {
      if (this.node.port) {
        this.node.port.onmessage = null;
        this.node.port.close();
      } else this.node.onaudioprocess = null;
      this.node.disconnect();
      this.node = null;
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
    this.stream = this.ctx = null;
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
    if (!window.isSecureContext) return fail("secure");
    if (!navigator.mediaDevices?.getUserMedia) return fail("device");
    this.active = true;
    status("wait");
    try {
      const audio = (this.ctx = new AudioContext());
      audio.resume().catch(() => fail("audioFail"));
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...(this.inputId ? { deviceId: { exact: this.inputId } } : {}),
          channelCount: 1,
          sampleRate: 16000,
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
      if (audio.state !== "running") await audio.resume();
      if (!current()) return;
      status("aiLoading");
      const worker = (this.worker = new Worker("/nvidia-v1/voice.js", {
        type: "module",
      }));
      const watchdog = () => {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => fail("aiFailed"), 120000);
      };
      watchdog();
      worker.onerror = () => fail("aiFailed");
      worker.onmessage = async ({ data }) => {
        if (!current()) return;
        if (data.failed) return fail("aiFailed");
        if (data.progress != null) {
          watchdog();
          status("aiLoading", data.progress + "%");
          return;
        }
        if (data.ready) {
          clearTimeout(this.timer);
          try {
            const node = await frameSource(
              audio,
              (frame) => {
                if (!current()) return;
                level(
                  Math.min(
                    1,
                    9 *
                      Math.sqrt(
                        frame.reduce((sum, x) => sum + x * x, 0) / frame.length,
                      ),
                  ),
                );
                const mono = to16k(frame);
                worker.postMessage(mono, [mono.buffer]);
              },
              current,
            );
            if (!current()) return;
            this.node = node;
            node.onprocessorerror = () => fail("audioFail");
            audio
              .createMediaStreamSource(stream)
              .connect(node)
              .connect(audio.destination);
            status("aiReady");
          } catch {
            fail("audioFail");
          }
          return;
        }
        if (typeof data.text === "string") {
          match(data.text, phrases, () => current() && accept() && current());
          if (current())
            status("aiReady", settings.transcript ? data.text : "");
        }
      };
    } catch (e) {
      if (!current()) return;
      if (
        this.inputId &&
        ["OverconstrainedError", "NotFoundError"].includes(e.name)
      ) {
        this.inputId = "";
        return fail("changed");
      }
      fail(
        {
          NotAllowedError: "denied",
          SecurityError: "denied",
          NotReadableError: "busy",
          AbortError: "busy",
        }[e.name] || (this.stream ? "aiFailed" : "device"),
      );
    }
  }
}

// Each input frame spans 20 ms at the actual Web Audio sample rate.
export function to16k(frame) {
  const result = new Float32Array(320);
  const ratio = frame.length / 320;
  for (let i = 0; i < 320; i++) {
    const start = i * ratio,
      end = Math.min(frame.length, (i + 1) * ratio);
    let sum = 0;
    for (let j = Math.floor(start); j < end; j++)
      sum += frame[j] * (Math.min(end, j + 1) - Math.max(start, j));
    result[i] = sum / ratio;
  }
  return result;
}

// Older WebKit versions may expose AudioWorklet but fail to load the module.
async function frameSource(audio, consume, current) {
  try {
    const embedded = document.getElementById("frames-source");
    const url = embedded
      ? "data:text/javascript;charset=utf-8," +
        encodeURIComponent(embedded.textContent)
      : "/frames.js";
    await audio.audioWorklet.addModule(url);
    if (!current()) return;
    const node = new AudioWorkletNode(audio, "dhikr-frames");
    node.port.onmessage = ({ data }) => consume(data);
    return node;
  } catch (error) {
    if (!current() || !audio.createScriptProcessor) throw error;
    const node = audio.createScriptProcessor(2048, 1, 1);
    const frame = new Float32Array(Math.round(audio.sampleRate / 50));
    let index = 0;
    node.onaudioprocess = ({ inputBuffer }) => {
      for (const sample of inputBuffer.getChannelData(0)) {
        frame[index++] = sample;
        if (index === frame.length) {
          consume(frame);
          index = 0;
        }
      }
    };
    return node;
  }
}
