// Local, user-trained isolated phrase matching. No recordings or persistent
// templates. A frame is 20 ms. A pause separates individual utterances.
const bins = Array.from({ length: 64 }, (_, i) => 150 + i * 55);
const bands = [0, 2, 4, 6, 9, 12, 16, 20, 25, 31, 38, 46, 55, 64];
export function spectrum(samples, rate) {
  const stride = Math.max(1, Math.floor(rate / 12000));
  const input = new Float32Array(Math.floor(samples.length / stride));
  let prev = 0;
  for (let i = 0; i < input.length; i++) {
    let x = 0;
    for (let j = 0; j < stride; j++) x += samples[i * stride + j] / stride;
    input[i] =
      (x - 0.96 * prev) *
      (0.54 - 0.46 * Math.cos((2 * Math.PI * i) / input.length));
    prev = x;
  }
  const energies = bins.map((f) => {
    const coeff = 2 * Math.cos((2 * Math.PI * f * stride) / rate);
    let a = 0,
      b = 0;
    for (const x of input) {
      const c = x + coeff * a - b;
      b = a;
      a = c;
    }
    return a * a + b * b - coeff * a * b;
  });
  const values = bands.slice(1).map((end, j) => {
    let power = 0;
    for (let k = bands[j]; k < end; k++) power += energies[k];
    return Math.log(1e-8 + power / (end - bands[j]));
  });
  const mean = values.reduce((a, b) => a + b) / values.length;
  const norm = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0)) || 1;
  return values.map((x) => (x - mean) / norm);
}
export function distance(a, b) {
  const n = a.length,
    m = b.length;
  if (!n || !m || n < m * 0.6 || n > m * 1.65) return Infinity;
  let prev = new Float64Array(m + 1).fill(Infinity);
  prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    const row = new Float64Array(m + 1).fill(Infinity);
    for (let j = 1; j <= m; j++) {
      if (Math.abs(i / n - j / m) > 0.24) continue;
      let dot = 0;
      for (let k = 0; k < a[i - 1].length; k++)
        dot += a[i - 1][k] * b[j - 1][k];
      row[j] =
        Math.max(0, 1 - dot) +
        Math.min(prev[j - 1], prev[j] + 0.09, row[j - 1] + 0.09);
    }
    prev = row;
  }
  return (prev[m] * 2) / (m + n);
}
export class Detector {
  noise = 0.002;
  silence = 0;
  utterance = [];
  overflow = false;
  voiced = 0;
  push(frame, rate) {
    const volume = Math.sqrt(
      frame.reduce((n, x) => n + x * x, 0) / frame.length,
    );
    const active = volume > Math.max(0.005, this.noise * 3);
    if (!active && !this.utterance.length) {
      this.noise = 0.96 * this.noise + 0.04 * volume;
      return;
    }
    if (active) {
      this.silence = 0;
      this.voiced++;
    } else this.silence++;
    if (this.utterance.length < 500) this.utterance.push(spectrum(frame, rate));
    else this.overflow = true;
    if (this.silence < 20) return;
    const result =
      this.overflow || this.voiced < 12 ? [] : this.utterance.slice(0, -20);
    this.silence = 0;
    this.voiced = 0;
    this.utterance = [];
    this.overflow = false;
    return result;
  }
}
export class Template {
  samples = [];
  get ready() {
    return this.samples.length === 3;
  }
  add(frames) {
    if (!frames.length) return "again";
    const scores = this.samples
      .map((a) => distance(a, frames))
      .sort((a, b) => a - b);
    if (!this.ready) {
      if (scores.length && scores[0] > 0.48) return "again";
      this.samples.push(frames);
      if (!this.ready) return "learn";
      const [a, b, c] = this.samples;
      const baseline = [distance(a, b), distance(b, c), distance(a, c)].sort(
        (a, b) => a - b,
      )[1];
      this.limit = Math.min(0.43, Math.max(0.24, baseline * 1.25 + 0.035));
      return "trained";
    }
    return scores[0] * 0.65 + scores[1] * 0.35 <= this.limit ? "hit" : "miss";
  }
}
