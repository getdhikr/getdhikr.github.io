import { copyFileSync } from "node:fs";
for (const file of [
  "ort.wasm.min.mjs",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
])
  copyFileSync(
    "node_modules/onnxruntime-web/dist/" + file,
    "public/nvidia-v1/" + file,
  );
