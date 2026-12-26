// The two shores share a waterline but scale independently of the app controls.
// Draw in local coordinates so both Istanbul landmarks survive a portrait crop.
export function paint(canvas, night, palette) {
  const W = canvas.clientWidth,
    H = canvas.clientHeight;
  if (!W || !H) return;
  const dpr = Math.min(2, devicePixelRatio, 3000 / W);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const c = canvas.getContext("2d", { willReadFrequently: true });
  c.scale(dpr, dpr);
  c.lineJoin = "round";
  c.lineCap = "round";
  let seed = 1453;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const bg = getComputedStyle(document.documentElement)
    .getPropertyValue("--bg")
    .trim();
  const tone = (day, dusk) => (night ? dusk : day);
  const ink = tone("#494452", "#122438"),
    tile = tone("#416378", "#1e3549"),
    lit = tone("#94b6c3", "#50758c");
  const wall = tone("#ef9674", "#955d59"),
    shade = tone("#bc6359", "#603e4d"),
    cream = tone("#ffe1ac", "#b28a71"),
    windowColor = tone("#474557", "#ffda86");
  const water = H * 0.69,
    phone = W < 680,
    u = Math.min(W / 1000, H / 596),
    edge = W * 0.16;
  const place = (x, y, s, draw) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    draw();
    c.restore();
  };
  function path(d, fill, width = 0, stroke = ink) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (width) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function rect(x, y, w, h, fill, width = 0) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = ink;
      c.strokeRect(x, y, w, h);
    }
  }
  function dot(x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }
  function fade(y, h, ...colors) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function arch(x, y, w, h, color = windowColor, border = 0) {
    path(
      `M${x} ${y}v${-h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y}Z`,
      color,
      border,
    );
  }
  function rows(mid, y, num, gap, w, h) {
    for (let i = 0; i < num; i++)
      arch(mid + (i - (num - 1) / 2) * gap - w / 2, y, w, h);
  }
  function dome(x, y, r) {
    place(x, y, r / 50, () => {
      path("M-50 0C-44 -39 44 -39 50 0Z", tile, 1.6);
      path(
        "M-35 -16Q-11 -36 18 -26Q39 -20 47 -3H24Q16 -26 -4 -25Q-23 -25 -35 -16",
        lit,
      );
      for (let i = -4; i <= 4; i++)
        path(`M${i * 10} -1 Q${i * 8} -23 0 -29`, null, 0.85, ink);
      rect(-51, -2, 102, 3, cream, 1);
      rect(-1, -39, 2, 10, "#ecac48", 0.65);
      dot(0, -36, 2, "#ffcf55");
      path("M-4 -46Q0 -38 4 -46Q5 -38 0 -38Q-5 -39 -4 -46", "#febe49", 0.7);
    });
  }
  function minaret(x, h, brick) {
    place(x, 0, h / 222, () => {
      const stone = brick ? wall : cream;
      path("M-9 0L-5 -166H5L9 0Z", stone, 1.45);
      path("M-8 0L-4 -165H0L-1 0Z", brick ? shade : tone("#ce947b", "#775764"));
      rect(2, -155, 1.4, 145, tone("#fff3cd", "#c69579"));
      path("M-9 -166H9L5 -156H-5Z", stone, 1.2);
      rect(-9, -169, 18, 4, cream, 1.1);
      rect(-4.4, -193, 8.8, 24, stone, 1.3);
      rect(-5, -192, 4, 22, brick ? shade : tone("#cf9f85", "#745665"));
      for (let i = -3; i < 4; i += 3) rect(i, -180, 1.5, 5, windowColor);
      path("M-6 -191L0 -219L6 -191Z", tile, 1.3);
      path("M0 -215L4.5 -192H1Z", lit);
      rect(-0.7, -225, 1.4, 8, ink);
      dot(0, -225, 1.6, "#df9a34");
      rect(-6, -153, 12, 1, ink);
    });
  }
  function sophia() {
    minaret(-90, 200, false);
    minaret(91, 204, false);
    minaret(-130, 228, true);
    minaret(130, 226, false);
    // Ribbed central dome, narrow clerestory and two massive corner piers.
    rect(-72, -120, 144, 123, wall, 2);
    rect(-70, -119, 140, 17, shade);
    dome(0, -120, 71);
    for (let i = -9; i <= 9; i++) {
      const a = i * 0.158;
      const x = 66 * Math.sin(a);
      rect(x - 1.5, -118, 3, 13, cream);
      arch(x - 1.65, -107, 3.3, 8);
    }
    rect(-74, -104, 148, 4, cream, 1.2);
    for (const side of [-1, 1]) {
      const x = side * 70;
      rect(x - 9, -109, 18, 105, wall, 1.5);
      rect(x - 8, -108, 6, 100, shade);
      path(`M${x - 11} -109l11 -8 11 8Z`, tile, 1.2);
      rows(x, -94, 2, 5, 2, 7);
      rect(side === 1 ? 63 : -118, -55, 55, 58, wall, 1.5);
      dome(side * 90, -56, 30);
      rows(side * 90, -40, 5, 9, 4, 10);
    }
    // Wide windowed arch with stepped ochre buttresses.
    arch(-56, -18, 112, 82, shade, 1.6);
    arch(-50, -18, 100, 75, cream, 1);
    arch(-45, -18, 90, 70, wall, 1);
    rows(0, -70, 5, 9, 4.5, 12);
    rows(0, -53, 9, 8.5, 5, 13);
    rect(-44, -51, 88, 3, cream, 1);
    rows(0, -30, 7, 11, 6, 16);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      path("M44 0V-54L53 -63V-82H71V-57L80 -49V-34L91 -27V0Z", wall, 1.8);
      path(
        "M61 -80H70V-56L79 -49V-33L90 -26V0H79V-26L69 -32V-49L61 -55Z",
        shade,
      );
      path("M49 -81L61 -90L75 -81Z", tile, 1.2);
      rect(52, -78, 19, 3, cream);
      rect(44, -51, 34, 2, cream);
      arch(56, -57, 4, 11);
      rect(97, -34, 17, 34, cream, 1);
      c.restore();
    }
    rect(-101, -23, 202, 24, cream, 1.3);
    for (let i = -4; i <= 4; i++) {
      rect(i * 22 - 11, -22, 22, 23, wall, 1);
      dome(i * 22, -22, 11);
      rows(i * 22, -4, 2, 7, 4, 10);
    }
    for (const i of [-1, 1]) {
      rect(i * 121 - 22, -18, 44, 22, cream, 1);
      dome(i * 121, -18, 23);
      rows(i * 121, -3, 4, 8, 4, 9);
    }
  }
  function galata() {
    path("M-22 0L-18 -89H18L22 0Z", cream, 1.7);
    path("M-21 0L-17 -88H-4V0Z", tone("#bd8066", "#72505b"));
    for (let i = 0; i < 36; i++)
      rect(rand() * 32 - 16, -rand() * 70 - 5, 3 + rand() * 3, 1.6, shade);
    for (const y of [-65, -44, -24]) rows(0, y, 4, 9, 3.7, 8);
    path("M-19 -76L-26 -86H26L19 -76Z", shade, 1.4);
    rect(-24, -108, 48, 22, cream, 1.6);
    rows(0, -90, 8, 6, 3.4, 12);
    rect(-27, -89, 54, 4, wall, 1.4);
    rect(-25, -106, 50, 3, shade);
    path("M-29 -108L0 -161L29 -108Z", tile, 1.5);
    path("M0 -157L4 -109H22Z", lit);
    rect(-0.7, -172, 1.4, 15, ink);
    dot(0, -172, 2, "#efb553");
    path("M0 -171q8 -4 17 0v9q-9 -4 -17 0Z", "#ce4d41");
    dot(6, -168, 2.4, "#fff");
    dot(7, -168, 2, "#ce4d41");
    path(
      "M10 -170l.55 1.4 1.6 .1-1.23 1 .36 1.6-1.28 -.9-1.3 .9 .36-1.6-1.25-1 1.65-.1Z",
      "#fff",
    );
  }
  function ferry() {
    path("M-61 -11H63L52 1H-48Z", ink, 1);
    path("M-55 -7H58L55 -4H-52Z", wall);
    rect(-46, -20, 93, 9, "#fff5d6", 1);
    rect(-37, -29, 73, 9, cream, 1);
    rect(-20, -36, 21, 7, cream, 1);
    rect(8, -42, 7, 13, "#e6a044", 1);
    rect(8, -43, 7, 4, ink);
    rect(-28, -49, 1, 20, ink);
    path("M-28 -48L-40 -46L-28 -43Z", "#c85148");
    for (let i = -6; i <= 6; i++) rect(i * 7 - 2, -18, 4, 4, tile);
    for (let i = -4; i <= 4; i++) rect(i * 7 - 2, -27, 4, 4, tile);
    rect(-42, -30, 84, 2, ink);
    path("M-61 0Q-28 4 67 0M-46 4L37 5", null, 2, "#fffce9");
  }
  const sky = night
    ? ["#112239", "#30516b", "#bf7f7a"]
    : ["#7bcddf", "#b6e1ea", "#ffe1ab"];
  rect(0, 0, W, water, fade(0, water, ...sky));
  const sun = W * (phone ? 0.795 : 0.766),
    top = water - (phone ? 216 : 238) * u,
    R = 49 * u;
  const halo = c.createRadialGradient(sun, top, 0, sun, top, 4 * R);
  halo.addColorStop(0, night ? "#ffedb176" : "#ffcd76de");
  halo.addColorStop(1, "#ffd99300");
  rect(0, 0, W, water, halo);
  if (night)
    for (let j = 0; j < 180; j++)
      dot(rand() * W, rand() * water, rand() + 0.25, "#fff8d4bb");
  dot(sun, top, R, night ? "#fff4cb" : "#fff7c5");
  for (const [x, y, s] of [
    [0.035, 245, 1],
    [0.265, 188, 0.76],
    [0.84, 175, 1.3],
    [0.94, 282, 0.84],
    [0.7, 206, 0.52],
    [0.156, 308, 0.48],
  ]) {
    place(W * x, water - y * u, s * u, () => {
      path(
        "M-92 0Q-86 -8 -64 -8Q-59 -27 -40 -23Q-28 -54 3 -44Q21 -39 26 -20Q49 -29 59 -8Q76 -9 93 0Z",
        tone("#fffdf0", "#61728b"),
      );
      path(
        "M-85 0Q-43 -12 -18 -5Q2 -17 21 -7Q44 -13 79 0Z",
        tone("#ffe8cb", "#59647d"),
      );
      rect(-67, 5, 99, 2, tone("#fff9e6", "#7e8698"));
    });
  }
  for (const [x, y, s] of [
    [0.22, 265, 1.2],
    [0.264, 240, 0.68],
    [0.19, 282, 0.76],
    [0.725, 298, 0.79],
    [0.687, 276, 0.94],
    [0.83, 258, 1.05],
  ]) {
    place(W * x, water - (y - (phone ? 34 : 0)) * u, s * u, () =>
      path(
        "M-12 -5Q-6 -6 0 1Q4 -7 13 -6Q6 -4 0 4Q-5 -3 -12 -5",
        tone("#425c67", "#ffeed1"),
      ),
    );
  }
  const houses = night
    ? ["#566382", "#82555a", "#636084", "#996e63"]
    : ["#f6b274", "#ffd593", "#ef8b69", "#fff0c6", "#7bb7ba", "#e98773"];
  function house(x, y, w, h) {
    const fill = houses[Math.floor(rand() * houses.length)];
    rect(x, y, w, h, fill, 1);
    rect(x + 1, y, w * 0.23, h, "#53334838");
    path(
      `M${x - 2} ${y}l${w * 0.44} -7h${w * 0.38}L${x + w + 2} ${y}Z`,
      tone("#bf5750", "#493b53"),
      1,
    );
    for (let k = 0; k < Math.floor(w / 6); k++)
      for (let j = 0; j < Math.floor(h / 9); j++)
        rect(
          x + 2 + 6 * k,
          y + 3 + j * 9,
          3,
          5,
          night && rand() < 0.35 ? ink : windowColor,
        );
  }
  function tree(x, y, h) {
    const leaf = tone("#237565", "#194353");
    place(x, y, h / 40, () => {
      path("M-2 0Q-14 -8 0 -40Q14 -8 2 0Z", leaf, 1);
      path("M0 -35Q11 -7 0 -3Z", tone("#659b64", "#32605d"));
    });
  }
  for (const right of [false, true]) {
    c.save();
    if (right) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    for (let i = 0; i < 3; i++) {
      const col = night
        ? ["#67718a", "#485d76", "#344962"]
        : ["#b3cad0", "#84b3b6", "#63969b"];
      const length = W * (0.62 - i * 0.07);
      c.beginPath();
      c.moveTo(0, water);
      for (let j = 0; j <= 100; j++) {
        const t = j / 100;
        c.lineTo(
          length * t,
          water -
            u *
              (1 - t) *
              (168 - i * 34 + Math.sin(t * 15 + i) * 19 + rand() * 8),
        );
      }
      c.lineTo(length, water);
      c.fillStyle = col[i];
      c.fill();
    }
    c.scale(u, u);
    const shore = (W / u) * 0.365,
      level = water / u;
    for (let j = 0; j < 65; j++) {
      const x = rand() * shore;
      const h = (right ? 113 : 82) * (1 - x / shore) + rand() * 17;
      rect(x, level - h, 10 + rand() * 16, h, tone("#709398", "#415165"));
      if (rand() > 0.5)
        rect(x + 3, level - h - 6, 3, 7, tone("#709398", "#415165"));
    }
    if (right) place((W / u) * 0.105, level - 75, 1.02, galata);
    if (!right) {
      const mid = edge / u;
      const park = tone("#368274", "#1d484f");
      path(`M0 ${level}v-58L${mid + 129} ${level - 52}q35 -2 76 52Z`, park);
      rect(mid - 143, level - 47, 286, 28, tone("#cf8966", "#815565"), 1.4);
      rect(mid - 145, level - 45, 290, 3, cream, 1);
      place(mid, level - 48, 1, sophia);
      for (let j = -14; j <= 15; j++) {
        const x = mid + j * 10;
        dot(x, level - 35 + Math.abs(j) * 0.4, 11 + rand() * 4, park);
        dot(
          x - 1,
          level - 40 + Math.abs(j) * 0.36,
          6 + rand() * 4,
          tone("#60995c", "#285762"),
        );
      }
      tree(mid + 144, level - 29, 48, park);
      tree(mid + 158, level - 25, 34, park);
    }
    for (let i = 0; i < 46; i++) {
      const x = rand() * shore;
      const h = (right ? 95 : 52) * (1 - x / shore) + rand() * 12;
      tree(x, level - 16, h);
    }
    for (let j = 0; j < 2; j++) {
      for (let x = -8; x < shore - j * 24;) {
        const w = 16 + Math.round(rand() * 17);
        const h =
          11 +
          (1 - x / shore) *
            (right ? 78 : 42) *
            (1 - j * 0.53) *
            (0.68 + rand() * 0.54);
        house(x, level - h, w, h);
        x += w;
      }
    }
    for (let j = 0; j < 40; j++) {
      const x = rand() * shore;
      dot(x, level - 5, 5 + rand() * 8, tone("#347f6c", "#1b4349"));
    }
    rect(0, level - 5, shore, 6, ink);
    rect(0, level - 5, shore, 2, cream);
    c.restore();
  }
  rect(
    0,
    water,
    W,
    H - water + 1,
    fade(
      water,
      H - water,
      tone("#3aa6b7", "#225772"),
      tone("#9ad8d5", "#21405b"),
      bg,
    ),
  );
  for (let j = 0; j < 64; j++) {
    c.globalAlpha = (1 - j / 64) * 0.47;
    c.drawImage(
      canvas,
      0,
      (water - 2 - j * 2) * dpr,
      W * dpr,
      2 * dpr,
      (rand() - 0.5) * 16,
      water + j * 1.4,
      W,
      1.6,
    );
  }
  c.globalAlpha = 1;
  for (let j = 0; j < 540; j++) {
    const x = rand() * W,
      y = water + rand() * H * 0.21;
    rect(
      x,
      y,
      rand() * 32 * u,
      1 + rand() * 0.8,
      Math.abs(x - sun) < R ? "#ffe5a6bb" : "#fffdfa83",
    );
  }
  const veil = c.createLinearGradient(0, 0, W, 0);
  for (const [at, a] of [
    [0, 0],
    [0.235, 0],
    [0.31, 0.13],
    [0.389, 0.91],
    [0.445, 1],
    [0.555, 1],
    [0.611, 0.91],
    [0.69, 0.13],
    [0.765, 0],
    [1, 0],
  ]) {
    veil.addColorStop(
      at,
      bg +
        Math.round(a * 248)
          .toString(16)
          .padStart(2, "0"),
    );
  }
  rect(0, 0, W, H, veil);
  rect(
    0,
    water,
    W,
    H - water + 1,
    fade(water, H - water, bg + "00", bg + "d9", bg),
  );
  const skyH = water - u * (phone ? 170 : 202);
  rect(0, 0, W, skyH, fade(0, skyH, bg, bg + "75", bg + "00"));
  place(W * 0.822, water + u * 26, phone ? 0.92 * u : 1.06 * u, ferry);
  if (palette === "black") rect(0, 0, W, H, "#0007");
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = (rand() - 0.5) * 6;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += v;
  }
  c.putImageData(pixels, 0, 0);
}
