import { InferenceSession, Tensor, env } from "./ort.wasm.min.mjs";

// Single-threaded WASM also works on Pages without cross-origin isolation.
env.wasm.numThreads = 1;
env.wasm.wasmPaths = new URL("./", import.meta.url).href;
const session = await InferenceSession.create(
  new URL("silero.onnx", import.meta.url).href,
  { executionProviders: ["wasm"] },
);
const sr = new Tensor("int64", BigInt64Array.of(16000n), []);
let state = new Tensor("float32", new Float32Array(256), [2, 1, 128]);
const samples = new Float32Array(64 + 512);
let index = 64,
  speech = 0,
  silence = 0;

async function infer() {
  const result = await session.run({
    input: new Tensor("float32", samples, [1, 576]),
    state,
    sr,
  });
  state = result.stateN;
  samples.copyWithin(0, 512);
  index = 64;
  const score = result.output.data[0];
  // Hysteresis keeps short pauses within the same utterance.
  if (score >= (speech ? 0.35 : 0.55)) {
    speech++;
    silence = 0;
  } else if (speech && ++silence >= 13) {
    if (speech >= 7) self.postMessage("count");
    speech = silence = 0;
  }
}

// Convert each 20 ms mono frame into 320 samples at 16 kHz.
async function processFrame(frame) {
  for (let i = 0; i < 320; i++) {
    const start = Math.floor((i * frame.length) / 320);
    const end = Math.floor(((i + 1) * frame.length) / 320);
    let sum = 0;
    for (let j = start; j < end; j++) sum += frame[j];
    samples[index++] = end > start ? sum / (end - start) : frame[start];
    if (index === samples.length) await infer();
  }
  self.postMessage("processed");
}
let pending = Promise.resolve();
self.onmessage = ({ data }) => {
  pending = pending
    .then(() => processFrame(data))
    .catch(() => {
      self.postMessage("failed");
      self.close();
    });
};
self.postMessage("ready");
