// Original panorama. Draw each bank independently so the central text stays clear
// even on narrow phones. The deterministic seed keeps the view still on resize.
export function paint(canvas, night, palette) {
  const W = canvas.clientWidth,
    H = canvas.clientHeight;
  if (!W || !H) return;
  const dpr = Math.min(2, devicePixelRatio, 3000 / W);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const c = canvas.getContext("2d");
  c.scale(dpr, dpr);
  let seed = 749;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const water = H * 0.69;
  const size = Math.min(W / 1250, H / 720);
  const unit = Math.max(size, Math.min(W / 700, 0.8));
  const bg = getComputedStyle(document.documentElement)
    .getPropertyValue("--bg")
    .trim();
  const sky = night
    ? ["#0c2130", "#254452", "#9b8272"]
    : ["#e5ede8", "#fff7e5", "#f4cf9e"];
  const fade = (y, h, ...colors) => {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
  };
  function dot(x, y, r, color) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  function shape(path, color) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }
  c.fillStyle = fade(0, water, ...sky);
  c.fillRect(0, 0, W, water);
  const sun = W * (W < 680 ? 0.868 : 0.815),
    top = water - Math.min((W < 680 ? 180 : 205) * unit, H * 0.31),
    R = (W < 680 ? 42 : 47) * unit;
  const halo = c.createRadialGradient(sun, top, 0, sun, top, 6 * R);
  halo.addColorStop(0, night ? "#f6dda851" : "#ffca74aa");
  halo.addColorStop(1, "#ffdb9000");
  c.fillStyle = halo;
  c.fillRect(0, 0, W, water);
  if (night)
    for (let i = 0; i < 140; i++)
      dot(random() * W, random() * water, 0.3 + random() * 0.85, "#fffff595");
  dot(sun, top, R, night ? "#fbecc6" : "#fffbe0");
  c.lineWidth = 0.75;
  for (const i of [1.18, 1.31, 1.78]) {
    c.beginPath();
    c.arc(sun, top, R * i, 0, Math.PI * 2);
    c.strokeStyle = night ? "#f0deb62c" : "#fffef387";
    c.stroke();
  }
  // Drifting bands of high clouds
  for (let j = 0; j < 26; j++) {
    const x = random() * W,
      y = water * (0.18 + random() * 0.7),
      s = 40 + random() * 140;
    c.fillStyle = night ? "#ffefde09" : "#fffef74d";
    c.beginPath();
    c.moveTo(x - s, y);
    c.bezierCurveTo(x - s * 0.8, y, x - s * 0.34, y - 3, x - s * 0.25, y - 2);
    c.quadraticCurveTo(x, y - s * 0.075, x + s * 0.24, y - 2);
    c.quadraticCurveTo(x + s * 0.72, y - 1, x + s, y);
    c.fill();
  }
  function bird(x, y, s, a) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(s, s);
    shape(
      "M-13 -5 Q-5 -5 0 0 Q4 -6 13 -6 Q6 -4 0 3 Q-5 -3 -13 -5",
      night ? "#d6e2dd" : "#637771",
    );
    c.restore();
  }
  for (const [x, y, s, a] of [
    [-104, -25, 0.63, -0.18],
    [-140, -52, 0.43, -0.14],
    [-73, -63, 0.39, 0.08],
    [104, -1, 0.46, 0.24],
  ])
    bird(sun + x * unit, top + y * unit, s * unit, a);
  const colors = night
    ? ["#5f6668", "#435661", "#2b4652", "#183843", "#102a32", "#0b2128"]
    : ["#dbbf97", "#c3b598", "#9fae99", "#698e83", "#3d716a", "#204e4d"];
  function tree(x, y, h, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y - h);
    c.bezierCurveTo(x - h * 0.13, y - h * 0.6, x - h * 0.12, y, x, y);
    c.bezierCurveTo(x + h * 0.12, y, x + h * 0.13, y - h * 0.6, x, y - h);
    c.fill();
  }
  function mosque(x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const shade = night ? "#16323a" : "#416963",
      roof = night ? "#0f2832" : "#365c57",
      light = night ? "#ffdb8c" : "#e5cc9e";
    function cap(x, y, r) {
      c.save();
      c.translate(x, y);
      c.scale(r, r);
      shape("M-1 0Q-1 -.69 0 -.98Q1 -.69 1 0Z", roof);
      shape("M0 -.98 Q.69 -.61 .62 0H1Q1 -.69 0 -.98", shade);
      c.fillStyle = roof;
      c.fillRect(-0.018, -1.26, 0.036, 0.3);
      dot(0, -1.24, 0.04, roof);
      c.restore();
    }
    function tower(x, h) {
      c.save();
      c.translate(x, 0);
      c.scale(h / 160, h / 160);
      shape("M-4 0L-2.3 -119 L0 -153 L2.3 -119 L4 0Z", roof);
      c.fillStyle = shade;
      c.fillRect(-2, -119, 4, 98);
      c.fillStyle = roof;
      c.fillRect(-0.55, -160, 1.1, 12);
      for (const v of [-114, -92, -71]) {
        shape("M-5 " + v + "h10v3l-3 4h-4l-3 -4Z", roof);
        c.fillStyle = light;
        c.fillRect(1, v + 1, 3, 0.8);
      }
      c.restore();
    }
    tower(-61, 153);
    tower(65, 154);
    tower(-42, 122);
    tower(47, 123);
    c.fillStyle = shade;
    c.fillRect(-33, -50, 66, 55);
    cap(0, -50, 33);
    for (let i = -4; i <= 4; i++) {
      c.fillStyle = light;
      c.fillRect(i * 6 - 1, -47, 2, 5);
    }
    for (const side of [-1, 1]) {
      c.fillStyle = shade;
      c.fillRect(33 * side - 19, -29, 38, 32);
      cap(33 * side, -29, 19);
    }
    for (let j = -5; j <= 5; j++) {
      c.fillStyle = shade;
      c.fillRect(j * 13 - 7, -14, 14, 19);
      cap(j * 13, -14, 7);
      c.fillStyle = light;
      c.fillRect(j * 13 - 1, -10, 3, 6);
    }
    c.restore();
  }
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    for (let layer = 0; layer < 6; layer++) {
      const length = W * [0.72, 0.575, 0.46, 0.365, 0.29, 0.218][layer];
      const height =
        [163, 201, 181, 151, 97, 50][layer] * unit * (side ? 1.07 : 1);
      const line = [];
      let drift = 0;
      for (let x = 0; x <= length; x += 1.5) {
        const t = x / length;
        drift = 0.953 * drift + (random() - 0.49) * 2.4;
        const h =
          (height +
            unit *
              (Math.sin(t * 9 + layer + side) * 26 +
                Math.sin(t * 31 + layer) * 9 +
                Math.sin(t * 50) * 4 +
                drift)) *
          (1 - t) ** 0.86;
        line.push([x, water - h]);
      }
      const col = colors[layer];
      c.beginPath();
      c.moveTo(0, water);
      for (const [x, y] of line) c.lineTo(x, y);
      c.lineTo(length, water);
      c.fillStyle = col;
      c.fill();
      if (layer >= 3) {
        for (const [x, y] of line) {
          dot(x, y + 1, unit * (1 + random() * 4), col);
          if (random() < 0.07) tree(x, y + 3, (8 + random() * 42) * unit, col);
        }
      }
      if (!side && layer === 4) {
        const mid = W * (W < 680 ? 0.12 : 0.14);
        const base = water - 52 * unit;
        c.fillStyle = night ? "#16323a" : "#416963";
        c.beginPath();
        c.ellipse(mid, water, 122 * unit, 54 * unit, 0, Math.PI, 2 * Math.PI);
        c.fill();
        mosque(mid, base, unit * (W < 680 ? 0.87 : 0.98));
        for (let j = -10; j <= 10; j++) {
          const x = mid + j * 10 * unit,
            y = base + Math.abs(j) * 2.6 * unit;
          c.fillStyle = colors[4];
          c.fillRect(x, y, 12 * unit, water - y);
          if (Math.abs(j) > 6)
            tree(x, y + 2, unit * (14 + random() * 36), colors[4]);
        }
      }
      if (layer === 4) {
        for (let i = 0; i < 160; i++) {
          const [x, y] = line[Math.floor(random() * line.length)];
          const h = (water - y) * random();
          c.fillStyle = night ? "#ffcf8380" : "#fcdfad73";
          c.fillRect(x, water - h, 1.6 * unit, 1.8 * unit);
        }
      }
    }
    c.restore();
  }
  c.fillStyle = fade(water, H - water, night ? "#526267" : "#b1c5b9", bg);
  c.fillRect(0, water, W, H - water + 1);
  // Broken reflections of the shoreline
  for (let j = 0; j < 105; j++) {
    const t = j / 105;
    c.globalAlpha = (1 - t) ** 2 * 0.48;
    c.drawImage(
      canvas,
      0,
      (water - 1 - j * 1.6) * dpr,
      W * dpr,
      2 * dpr,
      (random() - 0.5) * 16,
      water + j * 1.45,
      W,
      1.8,
    );
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 1200; i++) {
    const x = random() * W,
      y = water + random() * (H - water);
    c.fillStyle = night ? "#eee6d024" : "#fff9ed73";
    c.fillRect(x, y, random() * 35 * unit, 0.35 + random() * 0.95);
  }
  for (let j = 0; j < 115; j++) {
    const x = sun + (random() - 0.5) * 120 * unit,
      y = water + random() * 86;
    c.fillStyle = "#fff3c7b0";
    c.fillRect(x, y, random() * 24 * unit, 0.5 + random());
  }
  const veil = c.createLinearGradient(0, 0, W, 0);
  for (const [at, alpha] of [
    [0, 0],
    [0.19, 0.03],
    [0.35, 0.87],
    [0.44, 1],
    [0.56, 1],
    [0.65, 0.87],
    [0.81, 0.03],
    [1, 0],
  ]) {
    veil.addColorStop(
      at,
      bg +
        Math.round(alpha * 248)
          .toString(16)
          .padStart(2, "0"),
    );
  }
  c.fillStyle = veil;
  c.fillRect(0, 0, W, H);
  c.fillStyle = fade(water, H - water, bg + "00", bg + "cf", bg);
  c.fillRect(0, water, W, H - water + 1);
  c.fillStyle = fade(0, H * 0.37, bg, bg + "00");
  c.fillRect(0, 0, W, H * 0.37);
  if (palette === "black") {
    c.fillStyle = "#0009";
    c.fillRect(0, 0, W, H);
  }
  // Fine paper texture, rendered once.
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = (random() - 0.5) * 8;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += v;
  }
  c.putImageData(pixels, 0, 0);
}
