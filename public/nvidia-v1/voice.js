import { InferenceSession, Tensor, env } from "./ort.wasm.min.mjs";
import { features, decode, vocabulary } from "./features.js";

env.wasm.numThreads = 1;
env.wasm.wasmPaths = new URL("./", import.meta.url).href;
async function asset(name) {
  const response = await fetch(new URL(name, import.meta.url));
  if (!response.ok) throw Error(name);
  return response;
}

async function load() {
  const bytes = new Uint8Array(131635852);
  let offset = 0;
  for (let i = 0; i < 3; i++) {
    const part = await asset("model.int8.onnx.part" + i);
    const reader = part.body.getReader();
    let percent = -1;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes.set(value, offset);
      offset += value.length;
      const progress = Math.floor((offset * 100) / bytes.length);
      if (progress !== percent)
        self.postMessage({ progress: (percent = progress) });
    }
  }
  if (offset !== bytes.length) throw Error("Incomplete model");
  return InferenceSession.create(bytes, {
    executionProviders: ["wasm"],
    enableCpuMemArena: false,
  });
}

async function start() {
  const vocab = vocabulary(await (await asset("vocab.txt")).text());
  const session = await load();
  async function recognize(pcm) {
    const data = features(pcm);
    const length = data.length / 80;
    const { logprobs } = await session.run({
      audio_signal: new Tensor("float32", data, [1, 80, length]),
      length: new Tensor("int64", BigInt64Array.of(BigInt(length)), [1]),
    });
    self.postMessage({ text: decode(logprobs.data, vocab) });
  }
  // Silence only bounds inference windows. Only decoded text can increment the counter.
  const buffer = new Float32Array(16000 * 12);
  let used = 0,
    voiced = 0,
    quiet = 0,
    floor = 0.0015;
  let pending = Promise.resolve(),
    backlog = 0;
  self.onmessage = ({ data: frame }) => {
    const level = Math.sqrt(
      frame.reduce((sum, x) => sum + x * x, 0) / frame.length,
    );
    const active = level > Math.max(0.004, floor * 3);
    if (!voiced && !active) floor = 0.95 * floor + 0.05 * level;
    if (active) {
      voiced++;
      quiet = 0;
    } else quiet++;
    buffer.set(frame, used);
    used += frame.length;
    if (!voiced && used >= 4160) {
      buffer.copyWithin(0, 320, used);
      used -= 320;
    }
    if (used === buffer.length || (voiced && quiet >= 25)) {
      if (voiced >= 6) {
        if (++backlog > 4) return fail();
        // Align the leading context to the onset, not the audio callback.
        // Exclude trailing silence from NeMo feature normalization.
        const threshold = Math.max(0.01, floor * 4);
        const start = buffer
          .subarray(0, Math.min(used, 4160))
          .findIndex((x) => Math.abs(x) >= threshold);
        let end = used;
        if (quiet >= 25) {
          let last = used - 1;
          while (last > used - 26 * 320 && Math.abs(buffer[last]) < threshold)
            last--;
          end = Math.min(used, last + 1600);
        }
        const pcm = buffer.slice(Math.max(0, start - 3200), end);
        pending = pending
          .then(() => recognize(pcm))
          .then(() => backlog--)
          .catch(fail);
      }
      used = voiced = quiet = 0;
    }
  };
  self.postMessage({ ready: true });
}
function fail() {
  self.postMessage({ failed: true });
  self.close();
}
start().catch(fail);
