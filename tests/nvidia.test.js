import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decode, features, vocabulary } from "../public/nvidia-v1/features.js";
import { to16k } from "../speech.js";

const vocab = vocabulary(
  readFileSync(
    new URL("../public/nvidia-v1/vocab.txt", import.meta.url),
    "utf8",
  ),
);
test("CTC collapses adjacent duplicates and keeps repetitions after blanks", () => {
  const id = vocab.indexOf("▁الله");
  assert.ok(id > 0);
  const ids = [1024, id, id, 1024, id, 1024];
  const logits = new Float32Array(ids.length * vocab.length);
  ids.forEach((token, index) => {
    logits[index * vocab.length + token] = 1;
  });
  assert.equal(decode(logits, vocab), "الله الله");
});
test("20ms mono frames yield 320 samples at 16kHz", () => {
  for (const length of [160, 320, 882, 960]) {
    const samples = to16k(new Float32Array(length).fill(0.25));
    assert.equal(samples.length, 320);
    assert.ok(samples.every((x) => x === 0.25));
  }
});
test("NeMo receives 80 normalized channels, 100 frames per second", () => {
  const data = features(new Float32Array(16000));
  assert.equal(data.length, 8000);
  assert.ok(data.every((x) => x === 0));
});
