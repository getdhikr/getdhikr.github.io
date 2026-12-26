import { stone } from "./jade.js";
import { paint } from "./landscape.js";
const panorama = document.getElementById("panorama");
const strand = document.getElementById("strand");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let last = "",
  previously;
const beads = Array.from({ length: 33 }, (_, i) => {
  const bead = document.createElement("i");
  bead.style.setProperty("--turn", ((i * 137) % 360) + "deg");
  strand.append(bead);
  return bead;
});
// Project the centre of each stone onto the thread's curve. The smaller screens
// show a sliding window of the same 33 stones, maintaining finger-sized details.
export function progress(n, goal) {
  const per = goal ? (n ? (((n - 1) % goal) + 1) / goal : 0) : (n % 33) / 33;
  const done = per === 1 ? 33 : Math.floor(33 * per + 1e-9);
  previously = { n, goal };
  const width = strand.clientWidth;
  const night =
    getComputedStyle(document.documentElement).colorScheme === "dark";
  const visible = Math.min(33, Math.max(9, Math.floor(width / 33) | 1));
  const first = Math.max(
    0,
    Math.min(33 - visible, done - Math.floor(visible / 2)),
  );
  const gap = width / visible;
  const depth = strand.clientHeight * 0.55;
  for (let i = 0; i < 33; i++) {
    const bead = beads[i];
    const k = i - first;
    bead.hidden = k < 0 || k >= visible;
    if (bead.hidden) continue;
    const t = (k + 0.5) / visible;
    bead.style.left = t * 100 + "%";
    bead.style.top = (0.17 + 0.55 * 4 * t * (1 - t)) * 100 + "%";
    const slope = (4 * depth * (1 - 2 * t)) / width;
    const diameter = gap * Math.hypot(1, slope);
    bead.style.width = diameter * 0.953 + "px";
    bead.className = i < done ? "passed" : i === done ? "next" : "";
    bead.style.backgroundImage = stone(i < done, i % 5, night);
    bead.style.setProperty("--angle", Math.atan(slope) + "rad");
  }
}
export function scenery() {
  const html = document.documentElement;
  const night = getComputedStyle(html).colorScheme === "dark";
  const key = [
    html.className,
    panorama.clientWidth,
    panorama.clientHeight,
  ].join("/");
  if (last === key) return;
  last = key;
  paint(panorama, night, html.className.split(" ")[0]);
}
export function pulse() {
  if (reduced.matches || document.documentElement.classList.contains("reduce"))
    return;
  strand.getAnimations().forEach((animation) => animation.cancel());
  strand.animate(
    [
      { transform: "translateY(0)" },
      { transform: "translateY(4px)", offset: 0.34 },
      { transform: "translateY(0)" },
    ],
    { duration: 340, easing: "ease-out" },
  );
}
const observer = new ResizeObserver(() => {
  scenery();
  if (previously) progress(previously.n, previously.goal);
});
observer.observe(panorama);
observer.observe(strand);
