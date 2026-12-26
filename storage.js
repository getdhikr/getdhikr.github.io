import { languages } from "./languages.js";
export const key = "getdhikr-v2";
const guess = () =>
  navigator.languages
    .map((x) => (/^zh-(TW|HK|Hant)/i.test(x) ? "zh-Hant" : x.split("-")[0]))
    .find((x) => Object.hasOwn(languages, x)) || "en";
export function initial(legacy = {}) {
  const lang = Object.hasOwn(languages, legacy?.lang) ? legacy.lang : guess();
  const counts = {};
  for (let i = 0; i < 6; i++)
    if (Number.isSafeInteger(legacy?.counts?.[i]) && legacy.counts[i] > 0)
      counts[i] = legacy.counts[i];
  return {
    lang,
    seen: !!legacy?.counts,
    voice: lang === "tr" ? "tr-TR" : "ar-SA",
    i:
      Number.isInteger(legacy?.i) && legacy.i >= 0 && legacy.i < 6
        ? legacy.i
        : 0,
    goal: [0, 33, 99, 100].includes(legacy?.goal) ? legacy.goal : 33,
    counts,
    custom: {},
    favorites: [],
    recent: [],
    langs: [],
    lists: [],
    run: null,
    theme: "system",
    size: 100,
    noise: true,
    finish: true,
    auto: true,
    arabic: true,
    meaning: true,
    mode: "both",
    dayGoal: 0,
  };
}
let db;
export async function load(warn) {
  let state = initial(),
    history = {};
  try {
    const raw = localStorage.getItem(key);
    state = raw
      ? JSON.parse(raw)
      : initial(JSON.parse(localStorage.getItem("zikirmatik")));
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    warn();
  }
  try {
    db = await new Promise((resolve, reject) => {
      const r = indexedDB.open(key, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("days");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    history = await new Promise((resolve, reject) => {
      const r = db.transaction("days").objectStore("days").getAll();
      r.onsuccess = () =>
        resolve(Object.fromEntries(r.result.map((d) => [d.date, d])));
      r.onerror = () => reject(r.error);
    });
  } catch {
    warn();
  }
  return { state, history };
}
export function save(state, warn, days = [], clear = false) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    if (days.length || clear) {
      const t = db.transaction("days", "readwrite");
      t.onabort = warn;
      const store = t.objectStore("days");
      if (clear) store.clear();
      for (const d of days) store.put(d, d.date);
    }
  } catch {
    warn();
  }
}
