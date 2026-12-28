// NeMo log-mel filterbank at 16 kHz, centered 20 ms Hann window, 10 ms hop.
const fftSize = 512,
  hop = 160,
  channels = 80;
const windowFn = Float64Array.from(
  { length: 320 },
  (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 319),
);
const cos = Float64Array.from({ length: 256 }, (_, i) =>
  Math.cos((Math.PI * i) / 256),
);
const sin = Float64Array.from(
  { length: 256 },
  (_, i) => -Math.sin((Math.PI * i) / 256),
);
const reverse = Array.from({ length: 512 }, (_, i) =>
  parseInt(i.toString(2).padStart(9, "0").split("").reverse().join(""), 2),
);
const melStep = Math.log(6.4) / 27;
const edges = Array.from({ length: 82 }, (_, i) => {
  const m = (i * (15 + Math.log(8) / melStep)) / 81;
  return m < 15 ? (200 * m) / 3 : 1000 * Math.exp((m - 15) * melStep);
});
const filters = Array.from({ length: channels }, (_, k) => {
  const [low, center, high] = edges.slice(k, k + 3);
  const weights = [];
  for (let i = 1; i < 257; i++) {
    const f = (i * 16000) / fftSize;
    if (f > low && f < high)
      weights.push([
        i,
        (2 *
          Math.min((f - low) / (center - low), (high - f) / (high - center))) /
          (high - low),
      ]);
  }
  return weights;
});
function power(real, imag) {
  for (let size = 2; size <= fftSize; size *= 2) {
    const half = size / 2;
    for (let base = 0; base < fftSize; base += size) {
      for (let i = 0; i < half; i++) {
        const a = base + i,
          b = a + half,
          k = (i * fftSize) / size;
        const x = real[b] * cos[k] - imag[b] * sin[k],
          y = real[b] * sin[k] + imag[b] * cos[k];
        real[b] = real[a] - x;
        imag[b] = imag[a] - y;
        real[a] += x;
        imag[a] += y;
      }
    }
  }
  for (let i = 0; i < 257; i++) real[i] = real[i] ** 2 + imag[i] ** 2;
}
export function features(pcm) {
  const length = Math.floor(pcm.length / hop);
  const out = new Float32Array(channels * length);
  const re = new Float64Array(fftSize),
    im = new Float64Array(fftSize);
  for (let t = 0; t < length; t++) {
    re.fill(0);
    im.fill(0);
    for (let j = 0; j < 320; j++) {
      const i = t * hop + j - 160;
      if (i >= 0)
        re[reverse[j + 96]] = windowFn[j] * (pcm[i] - 0.97 * (pcm[i - 1] || 0));
    }
    power(re, im);
    for (let k = 0; k < channels; k++) {
      let sum = 0;
      for (const [i, w] of filters[k]) sum += re[i] * w;
      out[k * length + t] = Math.log(sum + 2 ** -24);
    }
  }
  for (let k = 0; k < channels; k++) {
    const band = out.subarray(k * length, (k + 1) * length);
    const mean = band.reduce((a, x) => a + x, 0) / length;
    const std =
      Math.sqrt(band.reduce((a, x) => a + (x - mean) ** 2, 0) / (length - 1)) +
      1e-5;
    for (let t = 0; t < length; t++) band[t] = (band[t] - mean) / std;
  }
  return out;
}

export function decode(logprobs, vocab) {
  let previous = -1,
    text = "";
  for (let start = 0; start < logprobs.length; start += vocab.length) {
    let best = 0;
    for (let i = 1; i < vocab.length; i++)
      if (logprobs[start + i] > logprobs[start + best]) best = i;
    if (best !== previous && best !== 1024) text += vocab[best];
    previous = best;
  }
  return text.replaceAll("▁", " ").trim();
}
export function vocabulary(raw) {
  const tokens = [];
  for (const line of raw.trimEnd().split(/\r?\n/)) {
    const split = line.lastIndexOf(" ");
    tokens[Number(line.slice(split + 1))] = line.slice(0, split);
  }
  if (tokens.length !== 1025 || tokens[1024] !== "<blk>")
    throw Error("Invalid CTC vocabulary");
  return tokens;
}
