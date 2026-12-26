// A small set of stone textures is shared across all 33 beads. Render once,
// not on each tap. The veins follow the curvature of the polished surface.
const cache = new Map();
export function stone(gold, variant, night) {
  const key = [gold, variant, night].join("/");
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement("canvas");
  const size = 104;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  const phase = variant * 1.71;
  const sin = Math.sin(phase),
    cos = Math.cos(phase);
  const tint = gold ? [231, 161, 65] : night ? [70, 174, 148] : [29, 126, 104];
  let seed = variant + 349;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const x = ((col + 0.5) * 2) / size - 1,
        y = ((row + 0.5) * 2) / size - 1;
      const r = x * x + y * y;
      if (r > 1) continue;
      const z = Math.sqrt(1 - r);
      const a = x * cos + y * sin,
        b = x * sin - y * cos;
      const stream =
        a +
        0.29 * z +
        0.07 * Math.sin(6 * b + phase + 2 * z) +
        0.028 * Math.sin(13 * b - 5 * a) +
        0.007 * Math.sin(32 * b + phase);
      const vein = Math.sin(stream * 8 + phase);
      const grain =
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 -
        0.5;
      const fleck = grain > 0.48 ? grain * 22 : grain * 6;
      const texture = gold
        ? 0.045 * Math.cos(28 * stream)
        : 0.118 * vein +
          0.044 * Math.sin(stream * 36) +
          0.14 * (1 - Math.abs(vein)) ** 12;
      const light = Math.max(0, z * 0.68 - x * 0.38 - y * 0.64);
      const edge = (1 - z) ** 2;
      const reflection = Math.exp(-((x + 0.3) ** 2 * 8 + (y + 0.52) ** 2 * 21));
      const glint = Math.exp(
        -((x + 0.29) ** 2 * 50 + (y + 0.56 + x * 0.3) ** 2 * 210),
      );
      const rim =
        Math.exp(-((z - 0.28) ** 2) * 37) * Math.max(0, 0.74 * y + 0.4 * x);
      const value = 0.32 + 0.68 * light + texture;
      const offset = (row * size + col) * 4;
      for (let k = 0; k < 3; k++) {
        img.data[offset + k] =
          tint[k] * value +
          fleck +
          edge * 77 +
          rim * 64 +
          reflection * 67 +
          glint * 108 +
          (gold ? 18 : 0);
      }
      img.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const image = 'url("' + canvas.toDataURL() + '")';
  cache.set(key, image);
  return image;
}
