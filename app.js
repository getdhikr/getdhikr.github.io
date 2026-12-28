import { progress, scenery, pulse } from "./strand.js";
import { library, categories } from "./library.js";
import { languages } from "./languages.js";
import { words } from "./words.js";
import { load, save, initial } from "./storage.js";
import {
  appleMobile,
  Listener,
  local,
  pack,
  install,
  supported,
} from "./speech.js";
import { normalize } from "./recognition.ts";
const icons = import.meta.glob(
  "/node_modules/lucide-static/icons/{languages,maximize,minimize,x,circle-dot,library,chart-no-axes-column,settings,sun,chevron-down,target,mic,square,undo-2,rotate-ccw,star,plus,pencil,trash-2,check,arrow-up,arrow-down,list-ordered,download,shield-check,pointer,hand,globe,book-open,sunrise,sliders-horizontal,moon,book-open-text}.svg",
  { query: "?raw", import: "default", eager: true },
);
const icon = (name) =>
  (icons["/node_modules/lucide-static/icons/" + name + ".svg"] || "").replace(
    "<svg",
    '<svg aria-hidden="true"',
  );
const $ = (id) => document.getElementById(id),
  dialog = document.querySelector("dialog"),
  content = $("content");
const esc = (str) =>
  String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const warn = () => ($("warning").textContent = w?.error || words.en.error);
let w,
  s,
  days,
  undo = [],
  last = 0,
  testing = false,
  tested = 0,
  lock;
const portable = location.protocol === "file:";
const windows = /Windows/i.test(
  navigator.userAgentData?.platform || navigator.userAgent,
);
const data = await load(warn);
s = data.state;
if (portable || !s.pattern) s.ai = false;
days = data.history;
const listener = new Listener(),
  dark = matchMedia("(prefers-color-scheme: dark)");
const persist = (list, clear) => {
  s.lastAction = undo.at(-1) || null;
  save(s, warn, list, clear);
};
if (
  s.lastAction &&
  days[s.lastAction.day]?.items[s.lastAction.i]?.[s.lastAction.kind] > 0
)
  undo.push(s.lastAction);
const date = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const format = (n) => n.toLocaleString(s.lang);
const sum = (d) =>
  Object.values(d?.items || {}).reduce((n, x) => n + x.tap + x.mic, 0);
const ids = () => [...library.keys(), ...Object.keys(s.custom)];
const entry = (i) => library[i] || s.custom[i];
const name = (i) => w.names[i] || entry(i)?.[0] || "—";
const phrases = (i) => {
  const [latin, arabic, , , extra = ""] = entry(i);
  return [
    latin,
    arabic,
    ...(s.sensitivity === "exact" && !s.custom[i] ? [] : extra.split("|")),
    i === 5 ? "" : name(i),
  ];
};
const step = () => s.run?.steps[s.run.index];
const id = () => step()?.[0] ?? s.i;
const value = () => s.run?.count ?? s.counts[s.i] ?? 0;
const goal = () => step()?.[1] ?? s.goal;
const btn = (label, fn, symbol = "", cls = "") => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.innerHTML = icon(symbol) + esc(label);
  b.onclick = fn;
  return b;
};
function tool(label, fn, symbol) {
  const b = btn("", fn, symbol);
  b.title = label;
  b.setAttribute("aria-label", label);
  return b;
}
function el(tag, cls = "", html = "") {
  const e = document.createElement(tag);
  e.className = cls;
  e.innerHTML = html;
  return e;
}
function show(title, html = "") {
  stop();
  $("heading").textContent = title;
  content.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function close() {
  stop();
  dialog.close();
  render();
}
$("close").onclick = close;
dialog.oncancel = (e) => {
  e.preventDefault();
  close();
};
function config() {
  if (!words[s.lang]) {
    try {
      const cached = JSON.parse(localStorage.getItem("translations-" + s.lang));
      if (
        cached &&
        Object.values(cached).every(
          (x) => typeof x === "string" && !/[<>"]/.test(x),
        )
      )
        words[s.lang] = cached;
    } catch {
      warn();
    }
  }
  w = { ...words.en, ...words[s.lang], ...languages[s.lang] };
  const root = document.documentElement;
  root.lang = s.lang;
  root.dir = ["ar", "ur", "fa", "ckb", "dv", "ps"].includes(s.lang)
    ? "rtl"
    : "ltr";
  root.className =
    (s.theme === "system" ? (dark.matches ? "dark" : "light") : s.theme) +
    (s.reduce ? " reduce" : "");
  root.style.fontSize = s.size + "%";
  document.title =
    s.lang === "tr"
      ? "GetDhikr – Sesli Zikirmatik ve Otomatik Zikir Sayacı"
      : s.lang === "en"
        ? "GetDhikr – Voice Activated Dhikr Counter & Digital Tasbih"
        : "GetDhikr · " + w.title;

  scenery();
  const isDark = getComputedStyle(root).colorScheme === "dark";
  $("themeSwitch").innerHTML = icon(isDark ? "sun" : "moon");
  $("themeSwitch").setAttribute("aria-label", w.theme);
  $("themeSwitch").title = w.theme;
  $("themeSwitch").setAttribute("aria-pressed", String(isDark));
  $("language").innerHTML = icon("globe") + s.lang.toUpperCase();
  $("language").setAttribute(
    "aria-label",
    w.language + " " + s.lang.toUpperCase(),
  );
  $("close").innerHTML = icon("x");
  $("close").setAttribute("aria-label", w.close);
  $("undo").innerHTML = icon("undo-2") + w.undo;
  $("reset").innerHTML = icon("rotate-ccw") + w.reset;
  $("tap").setAttribute("aria-label", w.count);
  $("count").setAttribute("aria-live", s.announce ? "polite" : "off");
  $("focus").innerHTML = icon(
    document.body.classList.contains("focus") ? "minimize" : "maximize",
  );
  $("focus").setAttribute("aria-label", w.focus);

  const home = btn(w.dhikr, () => window.scrollTo(0, 0), "circle-dot");
  home.setAttribute("aria-current", "page");
  document.querySelector("nav").replaceChildren(
    home,
    btn(w.lib, () => browse(), "book-open-text"),
    btn(w.history, () => stats(), "chart-no-axes-column"),
    btn(w.settings, settings, "settings"),
  );
  render();
}
function render() {
  const i = id(),
    n = value(),
    g = goal(),
    row = entry(i),
    today = sum(days[date()]);
  $("today").innerHTML =
    icon("sunrise") +
    w.today +
    " <b>" +
    format(today) +
    "</b>" +
    (s.dayGoal ? " / " + format(s.dayGoal) : "");
  document.body.classList.toggle(
    "long-text",
    row[1].length > 38 || name(i).length > 29,
  );
  $("pick").innerHTML = esc(name(i)) + icon("chevron-down");
  $("arabic").textContent = s.arabic ? row[1] : "";
  $("meaning").textContent = s.meaning
    ? s.lang === "tr" || s.custom[i]
      ? row[2]
      : s.lang === "ar"
        ? row[0]
        : row[3]
    : "";
  $("sequence").hidden = !s.run;
  if (s.run)
    $("sequence").textContent =
      s.run.name + " · " + (s.run.index + 1) + " / " + s.run.steps.length;
  if ($("count").textContent !== format(n)) $("count").textContent = format(n);
  $("count").style.setProperty(
    "--fit",
    Math.min(36, 136 / format(n).length) + "cqi",
  );
  const part = g && n ? (n % g || g) / g : 0;
  progress(n, g);
  $("hint").innerHTML =
    icon("pointer") +
    esc(w.touch || (s.lang === "en" ? "Tap to count" : w.count));
  $("hint").hidden = s.mode === "voice";
  $("ratio").textContent = g ? Math.round(part * 100) + "%" : "∞";
  $("goal").innerHTML =
    icon("target") +
    esc(w.goal) +
    " <b>" +
    (g ? format(g) : "∞") +
    "</b>" +
    (g
      ? '<span class="goalProgress">' +
        esc(
          new Intl.NumberFormat(s.lang, {
            style: "percent",
            maximumFractionDigits: 0,
          }).format(part),
        ) +
        "</span>"
      : "") +
    (part === 1 ? icon("check") : icon("chevron-down"));
  $("tap").setAttribute(
    "aria-label",
    w.count +
      " " +
      format(n) +
      " " +
      $("ratio").textContent +
      " " +
      $("hint").textContent,
  );
  $("undo").disabled = !undo.length && !n;
  $("reset").disabled = !n;
  $("beads").setAttribute("aria-label", $("hint").textContent);
  $("tap").disabled = $("beads").disabled = s.mode === "voice";
  $("mic").hidden = s.mode === "manual";
  const active = listener.active && !testing;
  $("mic").classList.toggle("active", active);
  document.body.classList.toggle("listening", active);
  if ($("mic").dataset.mode !== String(active) + s.lang) {
    $("mic").dataset.mode = String(active) + s.lang;
    $("mic").innerHTML =
      (active
        ? '<span class="wave" aria-hidden="true">' +
          "<i></i>".repeat(9) +
          "</span>" +
          icon("square")
        : icon("mic")) +
      (active ? w.stop : w.start) +
      (active
        ? ""
        : '<span class="soundmark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>');
  }
}
function stop(msg = "") {
  clearTimeout(silenceTimeout);
  clearTimeout(speechTimeout);
  $("inputInfo")?.remove();

  listener.stop();
  testing = false;
  $("status").textContent = msg;
  render();
}
function count(kind) {
  const i = id(),
    n = value(),
    g = goal(),
    day = date(),
    now = Date.now();
  if (n >= Number.MAX_SAFE_INTEGER || (s.run && n >= g)) return false;
  const d = (days[day] ??= { date: day, items: {}, ms: 0, completed: 0 });
  const x = (d.items[i] ??= { tap: 0, mic: 0, label: name(i) });
  const done = g > 0 && (n + 1) % g === 0;
  const elapsed =
    now - last < 60000 && date(new Date(last)) === day ? now - last : 0;
  last = now;
  undo.push({ day, i, kind, done, elapsed, run: s.run && { ...s.run } });
  if (undo.length > 300) undo.shift();
  d.ms += elapsed;
  x[kind]++;
  if (done) d.completed++;
  pulse();
  if (s.run) s.run.count++;
  else s.counts[i] = n + 1;
  s.recent = [i, ...s.recent.filter((v) => v !== i)].slice(0, 12);
  if (done ? s.finish : s.vibrate) navigator.vibrate?.(done ? 160 : 14);
  let proceed = true;
  if (done && s.run && s.auto && s.run.index + 1 < s.run.steps.length) {
    s.run.index++;
    s.run.count = 0;
  } else if (done && (s.run || s.stopGoal)) {
    proceed = false;
    stop("✓ " + w.completed);
  }
  persist([d]);
  render();
  return proceed;
}
$("tap").onclick = $("beads").onclick = () => count("tap");
$("undo").onclick = () => {
  const event = undo.pop();
  if (event) {
    const d = days[event.day];
    d.items[event.i][event.kind]--;
    d.ms -= event.elapsed;
    if (event.done) d.completed--;
    if (event.run) s.run = event.run;
    else s.counts[event.i]--;
    persist([d]);
  } else if (value()) {
    if (s.run) s.run.count--;
    else s.counts[s.i]--;
    persist();
  }
  $("status").textContent = "";
  render();
};
$("reset").onclick = () => {
  stop();
  if (confirm(w.confirm)) {
    if (s.run) s.run.count = 0;
    else s.counts[s.i] = 0;
    undo = [];
    persist();
    render();
  }
};
function offerPattern(status, test) {
  status.append(
    document.createElement("br"),
    btn(w.pattern, () => patternIntro(test), "mic", "primary"),
  );
}
function offerAI(test) {
  if (!portable)
    content.append(btn(w.ai, () => patternIntro(test, true), "download"));
}
function patternIntro(test, ai = false) {
  const i = test ? 0 : id();
  show(
    ai ? w.ai : w.pattern,
    "<h3>" +
      esc(name(i)) +
      "</h3><p>" +
      (ai ? w.aiIntro : w.patternIntro) +
      "</p>",
  );
  content.append(
    btn(
      w.start,
      () => {
        s.pattern = true;
        s.ai = ai;
        s.seen = true;
        if (!test && s.mode === "manual") s.mode = "both";
        persist();
        if (test) calibrate();
        else close();
        listen(test);
      },
      "mic",
      "primary",
    ),
  );
  if (!ai) offerAI(test);
  else content.append(btn(w.pattern, () => patternIntro(test), "mic"));
}
let silenceTimeout, speechTimeout;
function inputInfo(status, test) {
  const info = el("div");
  info.id = "inputInfo";
  const meter = el("meter");
  meter.setAttribute("aria-label", w.micLevel);
  const warning = el("small");
  warning.setAttribute("role", "status");
  const label = el("label");
  const source = el("select");
  label.textContent = w.inputName;
  label.hidden = true;
  label.append(source);
  info.append(label, meter, warning);
  status.after(info);
  const token = listener.token + 1;
  let heard = false,
    loaded = false;
  const isCurrent = () =>
    listener.token === token && listener.active && info.isConnected;
  async function loadDevices() {
    const track = listener.stream?.getAudioTracks?.()[0];
    const devices = await navigator.mediaDevices
      .enumerateDevices()
      .catch(() => []);
    if (!isCurrent()) return;
    const mics = devices.filter((d) => d.kind === "audioinput" && d.deviceId);
    const active =
      track?.getSettings?.().deviceId || listener.inputId || "default";
    if (s.pattern && mics.length) {
      label.hidden = false;
      for (const [n, m] of mics.entries()) {
        source.add(
          new Option(
            m.label || w.inputName + " " + (n + 1),
            m.deviceId,
            false,
            m.deviceId === active,
          ),
        );
      }
      source.onchange = () => {
        listener.inputId = source.value;
        listener.templates.clear();
        stop();
        listen(test);
      };
    }
    const monitor =
      /monitor of|\.monitor|stereo mix|stereo karışımı|stereomix|what u hear|loopback/i.test(
        track?.label || "",
      );
    if (monitor) {
      warning.textContent = w.monitor;
      if (!s.pattern)
        warning.append(btn(w.pattern, () => patternIntro(test), "mic"));
    }
    silenceTimeout = setTimeout(() => {
      if (!isCurrent() || heard || monitor) return;
      warning.textContent = w.silent;
      if (!s.pattern)
        warning.append(btn(w.pattern, () => patternIntro(test), "mic"));
    }, 4500);
  }
  return (v) => {
    if (!isCurrent()) return;
    if (!loaded) {
      loaded = true;
      loadDevices();
    }
    if (v > 0.045 && !heard) {
      heard = true;
      if (warning.textContent.startsWith(w.silent)) warning.replaceChildren();
    }
    meter.value = Math.min(1, v * 2);
  };
}
function listen(test = false) {
  testing = test;
  tested = 0;
  const status = test ? $("testResult") : $("status");
  $("inputInfo")?.remove();
  const signal = appleMobile && !s.pattern ? null : inputInfo(status, test);
  clearTimeout(speechTimeout);
  const warnLater = () => {
    clearTimeout(speechTimeout);
    const token = listener.token;
    speechTimeout = setTimeout(() => {
      if (
        listener.active &&
        listener.token === token &&
        !s.pattern &&
        !status.querySelector("button")
      ) {
        status.textContent = w.waitingSpeech;
        offerPattern(status, test);
      }
    }, 12000);
  };
  listener
    .start(
      s,
      () => phrases(test ? 0 : id()),
      () => {
        if (!test) return count("mic");
        tested++;
        if (tested === 3) {
          stop();

          status.textContent = "✓ 3 / 3";
          return false;
        }
        return true;
      },
      (key, text = "") => {
        const progress =
          test && (s.ai || !s.pattern || listener.templates.get(0)?.ready)
            ? tested + " / 3 · "
            : "";
        status.textContent = progress + w[key] + (text ? " · " + text : "");
        if (key === "aiFailed") offerPattern(status, test);
        if (
          !s.pattern &&
          [
            "denied",
            "device",
            "unavailable",
            "unsupported",
            "noPack",
            "blocked",
            "network",
            "paused",
          ].includes(key)
        )
          offerPattern(status, test);
        if (
          s.pattern &&
          listener.active &&
          ["learn", "hit", "trained"].includes(key)
        )
          status.append(
            document.createElement("br"),
            el("small", "", w.patternHint),
          );
        if (!s.pattern && ["wait", "listening"].includes(key)) warnLater();
        if (!listener.active) {
          clearTimeout(speechTimeout);
          $("inputInfo")?.remove();
          if (windows && ["denied", "device", "busy"].includes(key)) {
            status.append(
              document.createElement("br"),
              el("small", "", w.winMic),
            );
          }
        }

        render();
      },
      (v) => {
        signal?.(v);
        if (!s.reduce)
          document
            .querySelectorAll(".wave i")
            .forEach(
              (b, j) =>
                (b.style.height = 4 + v * (22 - 4 * Math.abs(4 - j)) + "px"),
            );
      },
      () => (test ? 0 : id()),
    )
    .catch(() => stop(w.audioFail));
}
function microphone(test = false) {
  if (listener.active) return stop(w.paused);
  if (s.pattern) return listen(test);
  if (!supported || (appleMobile && s.pattern !== false))
    return patternIntro(test);
  if (!s.local && !s.consent) {
    show(w.privacy, "<p>" + w.warn + "</p>");
    content.append(
      btn(
        w.start,
        () => {
          s.consent = true;
          persist();
          if (test) calibrate();
          else close();
          listen(test);
        },
        "mic",
        "primary",
      ),
    );
    content.append(btn(w.pattern, () => patternIntro(test), "mic"));
    offerAI(test);
  } else listen(test);
}
$("mic").onclick = () => microphone();
function calibrate() {
  show(
    w.test,
    "<p>" + w.say + '</p><h2 id="testResult" role="status">0 / 3</h2>',
  );

  if (s.pattern)
    content.append(
      el(
        "p",
        "",
        s.ai || listener.templates.get(0)?.ready ? w.patternHint : w.teachTest,
      ),
    );
  content.append(
    document.createElement("br"),
    btn(w.start, () => microphone(true), "mic", "primary"),
    btn(
      w.stop,
      () => {
        stop();

        $("testResult").textContent = tested + " / 3 · " + w.paused;
      },
      "square",
    ),
  );
}
function choose(i) {
  s.i = i;
  s.run = null;
  undo = [];
  last = 0;
  if (s.custom[i]?.[6] != null) s.goal = s.custom[i][6];
  persist();
  close();
}
function goals() {
  if (s.run) return sequence();
  show(w.goal);
  const set = (g) => {
    s.goal = g;
    undo = [];
    persist();
    close();
  };
  for (const g of [
    7, 10, 11, 33, 34, 40, 66, 99, 100, 313, 500, 1000, 10000, 0,
  ]) {
    const b = btn(g ? format(g) : "∞", () => set(g));
    b.setAttribute("aria-pressed", g === s.goal);
    content.append(b);
  }
  const f = el(
    "form",
    "row",
    '<input type="number" min="0" max="999999999" required aria-label="' +
      w.goal +
      '" value="' +
      s.goal +
      '">',
  );
  const ok = btn(w.save, null, "check", "primary");
  ok.type = "submit";
  f.append(ok);
  f.onsubmit = (e) => {
    e.preventDefault();
    set(+f.firstChild.value);
  };
  content.append(f);
}
$("goal").onclick = goals;
$("pick").onclick = () => browse();
$("sequence").onclick = () => sequence();
$("language").onclick = lang;
let previousTheme;
$("themeSwitch").onclick = () => {
  const night =
    getComputedStyle(document.documentElement).colorScheme === "dark";
  const wasDark =
    previousTheme === "system"
      ? dark.matches
      : ["dark", "blue", "black"].includes(previousTheme);
  const next =
    previousTheme && wasDark !== night
      ? previousTheme
      : night
        ? "light"
        : "dark";
  previousTheme = s.theme;
  s.theme = next;
  persist();
  config();
};
$("focus").onclick = () => {
  const focus = document.body.classList.toggle("focus");
  if (focus) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen();
  config();
};
document.onfullscreenchange = () => {
  if (!document.fullscreenElement) {
    document.body.classList.remove("focus");
    config();
  }
};
function searchBox() {
  content.insertAdjacentHTML(
    "beforeend",
    '<input type="search" aria-label="' +
      w.search +
      '" placeholder="' +
      w.search +
      '">',
  );
  const input = content.querySelector("input[type=search]");
  input.oninput = () =>
    content
      .querySelectorAll("[data-term]")
      .forEach(
        (row) =>
          (row.hidden = !normalize(row.dataset.term).includes(
            normalize(input.value),
          )),
      );
}
function lang() {
  show(w.language);
  searchBox();
  const labels = new Intl.DisplayNames([s.lang], { type: "language" });
  for (const l of new Set([s.lang, ...s.langs, ...Object.keys(languages)])) {
    const text = languages[l].name + " · " + labels.of(l);
    const b = btn(
      text,
      () => {
        s.lang = l;
        s.langs = [l, ...s.langs.filter((v) => v !== l)].slice(0, 4);
        persist();
        config();
        close();
      },
      s.lang === l ? "check" : "",
      "wide",
    );
    b.dataset.term = text + " " + l;
    content.append(b);
  }
}
function browse(filter = "all") {
  show(w.lib);
  content.append(
    btn(w.sequence, () => sequence(), "list-ordered"),
    btn(w.add, () => edit(), "plus"),
  );
  searchBox();
  for (const k of ["all", "favorite", "recent", "custom"]) {
    const b = btn(w[k], () => browse(k));
    b.setAttribute("aria-pressed", filter === k);
    content.append(b);
  }
  const cat = el("select", "wide");
  cat.setAttribute("aria-label", w.lib);
  for (const k of ["all", ...Object.keys(categories)])
    cat.add(new Option(w[k] || k, k, false, k === filter));
  cat.onchange = () => browse(cat.value);
  content.append(cat);
  const list =
    categories[filter] ||
    (filter === "recent"
      ? s.recent
      : filter === "favorite"
        ? s.favorites
        : filter === "custom"
          ? Object.keys(s.custom)
          : ids());
  if (!list.length) content.append(el("p", "", w.empty));
  for (const i of list) {
    const x = entry(i),
      fav = s.favorites.includes(i),
      r = el("div", "row item");
    r.dataset.term = [name(i), ...x].join(" ");
    const b = btn("", () => choose(i), "", i === id() ? "selected" : "");
    b.innerHTML =
      "<span>" +
      esc(name(i)) +
      '<br><small lang="ar" dir="rtl">' +
      esc(x[1]) +
      "</small>" +
      (x[5] ? "<br><small>" + w.source + " · " + esc(x[5]) + "</small>" : "") +
      "</span>";
    r.append(b);
    if (s.custom[i]) r.append(tool(w.edit, () => edit(i), "pencil"));
    const star = tool(
      w.favorite,
      () => {
        s.favorites = fav
          ? s.favorites.filter((v) => v !== i)
          : [...s.favorites, i];
        persist();
        browse(filter);
      },
      "star",
    );
    star.setAttribute("aria-pressed", fav);
    r.append(star);
    content.append(r);
  }
}
function edit(i) {
  const x = entry(i) || [];
  show(w.custom);
  const form = el("form");
  for (const [n, k] of [
    [0, "nameLabel"],
    [1, "arabic"],
    [2, "meaning"],
    [4, "aliases"],
    [6, "goal"],
  ]) {
    form.insertAdjacentHTML(
      "beforeend",
      "<label>" +
        w[k] +
        '<input name="f' +
        n +
        '" maxlength="400" ' +
        (n === 0
          ? "required"
          : n === 6
            ? 'type="number" min="0" max="999999999" required'
            : "") +
        ' value="' +
        esc(x[n] ?? (n === 6 ? s.goal : "")) +
        '"></label>',
    );
  }
  const submit = btn(w.save, null, "check", "primary");
  submit.type = "submit";
  form.append(submit);
  form.onsubmit = (e) => {
    e.preventDefault();
    const f = (n) => form.elements["f" + n].value.trim();
    if (!normalize(f(0))) return alert(w.invalid);
    s.custom[i || crypto.randomUUID()] = [
      f(0),
      f(1),
      f(2),
      "",
      f(4),
      "",
      +f(6),
    ];
    persist();
    browse("custom");
  };
  if (i)
    form.append(
      btn(
        w.remove,
        () => {
          if (!confirm(w.remove + " · " + name(i) + "?")) return;
          if (s.run?.steps.some(([j]) => i === j)) s.run = null;
          s.lists = s.lists
            .map((l) => ({ ...l, steps: l.steps.filter(([j]) => j !== i) }))
            .filter((l) => l.steps.length);
          delete s.custom[i];
          delete s.counts[i];
          undo = [];
          s.favorites = s.favorites.filter((v) => v !== i);
          s.recent = s.recent.filter((v) => v !== i);
          if (s.i === i) s.i = 0;
          persist();
          browse();
        },
        "trash-2",
      ),
    );
  content.append(form);
}
function sequence() {
  show(w.sequence);
  const run = s.run;
  if (run) {
    content.append(
      el(
        "h3",
        "",
        esc(run.name) + " · " + (run.index + 1) + " / " + run.steps.length,
      ),
    );
    if (run.count === goal() && run.index + 1 < run.steps.length)
      content.append(
        btn(
          w.next,
          () => {
            run.index++;
            run.count = 0;
            persist();
            close();
          },
          "check",
          "primary",
        ),
      );
    content.append(
      btn(
        w.end,
        () => {
          s.run = null;
          undo = [];
          persist();
          close();
        },
        "square",
      ),
    );
  }
  const preset = {
    name: w.after,
    steps: [
      [0, 33],
      [1, 33],
      [2, 34],
    ],
  };
  for (const [index, l] of [preset, ...s.lists].entries()) {
    const r = el("div", "row item");
    r.append(
      btn(
        l.name + " · " + l.steps.map((a) => a[1]).join(" + "),
        () => {
          if (run && !confirm(w.confirm)) return;
          s.run = { ...l, index: 0, count: 0 };
          undo = [];
          persist();
          close();
        },
        "list-ordered",
      ),
    );
    if (index) r.append(tool(w.edit, () => editList(index - 1), "pencil"));
    content.append(r);
  }
  content.append(btn(w.add, () => editList(), "plus", "primary"));
}
function editList(index) {
  const l = structuredClone(
    s.lists[index] || { name: "", steps: [[id(), goal() || 33]] },
  );
  function draw() {
    show(
      w.sequence,
      '<input id="listname" maxlength="100" aria-label="' +
        w.nameLabel +
        '" placeholder="' +
        w.nameLabel +
        '" value="' +
        esc(l.name) +
        '">',
    );
    $("listname").oninput = (e) => (l.name = e.target.value);
    l.steps.forEach((a, j) => {
      const r = el(
        "div",
        "row",
        '<select aria-label="' +
          w.dhikr +
          '"></select><input type="number" min="1" aria-label="' +
          w.goal +
          '" value="' +
          a[1] +
          '">',
      );
      const options = ids();
      for (const i of options)
        r.firstChild.add(new Option(name(i), i, false, i === a[0]));
      r.firstChild.onchange = (e) => (a[0] = options[e.target.selectedIndex]);
      r.lastChild.oninput = (e) => (a[1] = +e.target.value);
      if (j)
        r.append(
          tool(
            "↑",
            () => {
              l.steps.splice(j - 1, 0, ...l.steps.splice(j, 1));
              draw();
            },
            "arrow-up",
          ),
        );
      if (l.steps.length > 1)
        r.append(
          tool(
            w.remove,
            () => {
              l.steps.splice(j, 1);
              draw();
            },
            "x",
          ),
        );
      content.append(r);
    });
    content.append(
      btn(
        w.add,
        () => {
          l.steps.push([0, 33]);
          draw();
        },
        "plus",
      ),
      btn(
        w.save,
        () => {
          if (
            !l.name.trim() ||
            l.steps.some((a) => !Number.isSafeInteger(a[1]) || a[1] < 1)
          )
            return alert(w.invalid);
          s.lists[index ?? s.lists.length] = l;
          persist();
          sequence();
        },
        "check",
        "primary",
      ),
    );
    if (index != null)
      content.append(
        btn(
          w.remove,
          () => {
            if (confirm(w.remove + "?")) {
              s.lists.splice(index, 1);
              persist();
              sequence();
            }
          },
          "trash-2",
        ),
      );
  }
  draw();
}
function calendar(month = new Date()) {
  const y = month.getFullYear(),
    m = month.getMonth(),
    first = new Date(y, m, 1);
  show(w.calendar);
  const head = el("div", "row item");
  head.append(
    btn(w.previous, () => calendar(new Date(y, m - 1, 1))),
    el(
      "b",
      "",
      first.toLocaleDateString(s.lang, { month: "long", year: "numeric" }),
    ),
    btn(w.next, () => calendar(new Date(y, m + 1, 1))),
  );
  const grid = el("div", "calendar");
  for (let j = 1; j <= 7; j++)
    grid.append(
      el(
        "small",
        "",
        new Date(2024, 0, j).toLocaleDateString(s.lang, { weekday: "narrow" }),
      ),
    );
  for (let j = 0; j < (first.getDay() + 6) % 7; j++) grid.append(el("span"));
  for (let j = 1; j <= new Date(y, m + 1, 0).getDate(); j++) {
    const day = new Date(y, m, j),
      n = sum(days[date(day)]);
    grid.append(
      el("div", n ? "filled" : "", format(j) + "<br><b>" + format(n) + "</b>"),
    );
  }
  content.append(
    head,
    grid,
    btn(w.history, () => stats(), "chart-no-axes-column"),
  );
}
function stats(period = 7) {
  show(w.history);
  content.append(btn(w.calendar, () => calendar(), "circle-dot"));
  for (const n of [7, 30, 365, 0]) {
    const b = btn(n ? n + " " + w.days : w.all, () => stats(n));
    b.setAttribute("aria-pressed", n === period);
    content.append(b);
  }
  const start = new Date();
  start.setDate(start.getDate() - period + 1);
  const subset = Object.keys(days)
    .filter((k) => !period || k >= date(start))
    .sort()
    .reverse();
  const breakdown = new Map();
  let mic = 0,
    tap = 0,
    ms = 0,
    completed = 0;
  for (const k of subset) {
    const d = days[k];
    ms += d.ms;
    completed += d.completed;
    for (const [i, v] of Object.entries(d.items)) {
      mic += v.mic;
      tap += v.tap;
      const label = entry(i) ? name(i) : v.label;
      breakdown.set(label, (breakdown.get(label) || 0) + v.tap + v.mic);
    }
  }
  content.append(
    el("h2", "", w.total + " · " + format(mic + tap)),
    el(
      "p",
      "",
      w.start +
        " " +
        format(mic) +
        " · " +
        w.manual +
        " " +
        format(tap) +
        "<br>" +
        w.completed +
        " " +
        format(completed) +
        " · " +
        w.time +
        " " +
        Math.floor(ms / 60000) +
        ":" +
        String(Math.floor(ms / 1000) % 60).padStart(2, "0"),
    ),
  );
  const max = Math.max(1, ...subset.map((k) => sum(days[k])));
  for (const k of subset) {
    const n = sum(days[k]);
    content.append(
      el(
        "div",
        "bar",
        new Date(k + "T12:00").toLocaleDateString(s.lang) +
          '<i style="width:' +
          (100 * n) / max +
          '%"></i>' +
          format(n),
      ),
    );
  }
  if (!subset.length) content.append(el("p", "", w.empty));
  for (const [l, n] of breakdown)
    content.append(el("p", "", esc(l) + " · " + format(n)));
  content.append(
    btn("CSV", () => download(true), "download"),
    btn("JSON", () => download(false), "download"),
    btn(
      w.clear,
      () => {
        if (confirm(w.clear + "?")) {
          undo = [];
          days = {};
          last = 0;
          persist([], true);
          stats();
        }
      },
      "trash-2",
    ),
  );
}
function download(csv) {
  const lines = ["date,id,tap,mic"];
  for (const d of Object.values(days))
    for (const [i, x] of Object.entries(d.items))
      lines.push([d.date, i, x.tap, x.mic].join(","));
  const a = el("a");
  a.href = URL.createObjectURL(
    new Blob(
      [csv ? lines.join("\r\n") : JSON.stringify({ version: 2, s, days })],
      { type: csv ? "text/csv" : "application/json" },
    ),
  );
  a.download = "GetDhikr-" + date() + (csv ? ".csv" : ".json");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const modes = ["both", "voice", "manual"],
  themes = ["system", "light", "dark", "black", "sand", "blue", "sage"];
const switches = [
  "arabic",
  "meaning",
  "stopGoal",
  "auto",
  "noise",
  "transcript",
  "vibrate",
  "finish",
  "wake",
  "reduce",
  "announce",
];
const voices = [
  "ar-SA",
  "ar-EG",
  "ar-AE",
  "tr-TR",
  "en-US",
  "en-GB",
  "ur-PK",
  "id-ID",
  "ms-MY",
  "de-DE",
  "fr-FR",
  "fa-IR",
  ...Object.keys(languages),
];
function valid({ version, s: v, days: h }) {
  const num = (x) => Number.isSafeInteger(x) && x >= 0,
    str = (x) => typeof x === "string",
    obj = (x) => x && typeof x === "object" && !Array.isArray(x);
  if (
    version !== 2 ||
    !obj(v) ||
    !obj(h) ||
    !Object.hasOwn(languages, v.lang) ||
    !voices.includes(v.voice) ||
    !themes.includes(v.theme) ||
    !modes.includes(v.mode) ||
    ![85, 100, 115, 130].includes(v.size) ||
    !num(v.goal) ||
    !num(v.dayGoal)
  )
    return false;
  const custom = (x) => typeof x === "string" && /^[a-f0-9-]{36}$/.test(x);
  const ok = (x) =>
    (num(x) && x < library.length) || (custom(x) && Object.hasOwn(v.custom, x));
  const key = (x) => custom(x) || (String(Number(x)) === x && ok(Number(x)));
  const list = (x) =>
    obj(x) &&
    str(x.name) &&
    Array.isArray(x.steps) &&
    x.steps.length &&
    x.steps.every((a) => Array.isArray(a) && ok(a[0]) && num(a[1]) && a[1] > 0);
  return (
    obj(v.custom) &&
    Object.entries(v.custom).every(
      ([k, x]) =>
        custom(k) &&
        Array.isArray(x) &&
        x.length === 7 &&
        x.slice(0, 6).every(str) &&
        num(x[6]),
    ) &&
    ok(v.i) &&
    obj(v.counts) &&
    Object.entries(v.counts).every(([i, n]) => key(i) && num(n)) &&
    [v.recent, v.favorites].every((a) => Array.isArray(a) && a.every(ok)) &&
    Array.isArray(v.langs) &&
    v.langs.every((l) => Object.hasOwn(languages, l)) &&
    Array.isArray(v.lists) &&
    v.lists.every(list) &&
    (!v.run ||
      (list(v.run) &&
        num(v.run.index) &&
        v.run.index < v.run.steps.length &&
        num(v.run.count))) &&
    Object.entries(h).every(
      ([k, d]) =>
        /^\d{4}-\d\d-\d\d$/.test(k) &&
        d.date === k &&
        num(d.ms) &&
        num(d.completed) &&
        obj(d.items) &&
        Object.entries(d.items).every(
          ([i, a]) => key(i) && num(a.tap) && num(a.mic) && str(a.label),
        ),
    )
  );
}
async function restore(file) {
  if (!file) return;
  try {
    const b = JSON.parse(await file.text());
    if (!valid(b)) return alert(w.invalid);
    if (confirm(w.replace)) {
      listener.templates.clear();
      s = b.s;
      s.pattern = false;
      s.ai = false;
      s.consent = false;
      days = b.days;
      undo = [];
      last = 0;
      delete s.lastAction;
      persist(Object.values(days), true);
      config();
      close();
    }
  } catch {
    alert(w.invalid);
  }
}
async function wake() {
  await lock?.release();
  if (s.wake && !document.hidden) {
    try {
      lock = await navigator.wakeLock.request("screen");
    } catch {
      $("warning").textContent = w.wakeFail;
    }
  }
}
async function translate(button) {
  const lang = s.lang;
  const abort = new AbortController();
  const cancel = () => abort.abort();
  dialog.addEventListener("close", cancel, { once: true });
  let engine;
  try {
    const opts = { sourceLanguage: "en", targetLanguage: lang };
    const state = await window.Translator.availability(opts);
    if (state === "unavailable") {
      button.textContent = "Unavailable";
      return;
    }
    if (state !== "available" && !confirm(w.download)) return;
    button.disabled = true;
    button.textContent = w.wait;
    engine = await window.Translator.create({
      ...opts,
      signal: abort.signal,
      monitor: (m) =>
        m.addEventListener(
          "downloadprogress",
          (e) => (button.textContent = Math.round(e.loaded * 100) + "%"),
        ),
    });
    const result = {};
    for (const [k, v] of Object.entries(words.en)) {
      if (abort.signal.aborted || s.lang !== lang) return;
      result[k] = esc(await engine.translate(v));
    }
    try {
      localStorage.setItem("translations-" + lang, JSON.stringify(result));
    } catch {
      warn();
    }
    words[lang] = result;
    config();
    settings();
  } catch {
    button.textContent = "Unavailable";
  } finally {
    button.disabled = false;
    engine?.destroy();
    dialog.removeEventListener("close", cancel);
  }
}
function settings() {
  show(w.settings);
  content.append(btn(w.language + " · " + w.name, lang, "languages"));
  if (!words[s.lang] && window.Translator)
    content.append(
      btn(w.translate, (e) => translate(e.currentTarget), "download"),
    );
  function select(k, opts, labels) {
    const r = el("label", "", w[k]),
      input = el("select");
    opts.forEach((x, i) =>
      input.add(new Option(labels?.[i] ?? x, x, false, x === s[k])),
    );
    input.onchange = () => {
      if (k === "theme") previousTheme = undefined;
      s[k] = opts[input.selectedIndex];
      persist();
      config();
      if (k === "voice") settings();
    };
    r.append(input);
    content.append(r);
  }
  function toggle(k) {
    const r = el(
      "label",
      "",
      w[k] + '<input type="checkbox" ' + (s[k] ? "checked" : "") + ">",
    );
    r.lastChild.onchange = (e) => {
      s[k] = e.target.checked;
      persist();
      config();
      if (k === "wake") wake();
    };
    content.append(r);
  }
  select("theme", themes, [
    w.system,
    "Soft Ivory",
    "Deep Emerald",
    "AMOLED",
    "Sand & Gold",
    "Midnight Blue",
    "Sage",
  ]);
  select("size", [85, 100, 115, 130], ["85%", "100%", "115%", "130%"]);
  select("mode", modes, [w.both, w.start, w.manual]);
  const daily = el(
    "label",
    "",
    w.dayGoal +
      '<input type="number" min="0" max="999999999" value="' +
      s.dayGoal +
      '">',
  );
  daily.lastChild.onchange = (e) => {
    if (e.target.validity.valid) {
      s.dayGoal = +e.target.value;
      persist();
      render();
    }
  };
  content.append(daily);
  select("sensitivity", ["balanced", "exact"], [w.balanced, w.exact]);
  select(
    "voice",
    voices,
    voices.map((x) =>
      new Intl.DisplayNames([s.lang], { type: "language" }).of(x),
    ),
  );
  if (!s.pattern && (local || s.local)) {
    toggle("local");
    const b = btn(
      w.pack,
      async () => {
        try {
          b.disabled = true;
          const state = await pack(s.voice);
          if (state === "downloadable" && confirm(w.download))
            b.textContent = (await install(s.voice)) ? w.ready : w.unsupported;
          else
            b.textContent =
              state === "available"
                ? w.ready
                : state === "downloading"
                  ? w.wait
                  : state === "downloadable"
                    ? w.install
                    : w.unsupported;
        } catch {
          b.textContent = w.unsupported;
        } finally {
          b.disabled = false;
        }
      },
      "download",
    );
    content.append(b);
  } else if (!s.pattern) content.append(el("small", "", w.local + " · —"));
  const choice = btn(
    s.pattern ? w.native : w.pattern,
    () => {
      if (s.pattern) {
        s.pattern = false;
        s.ai = false;
        persist();
        settings();
      } else patternIntro(false);
    },
    "mic",
  );
  content.append(choice);
  if (s.ai)
    content.append(
      el("p", "", w.ai),
      btn(w.pattern, () => patternIntro(false), "mic"),
    );
  else offerAI(false);
  if (s.pattern)
    content.append(el("p", "", w.privateMode + " " + w.patternHint));
  if (listener.templates.size)
    content.append(
      btn(
        w.forget,
        () => {
          listener.templates.clear();
          settings();
        },
        "trash-2",
      ),
    );
  content.append(btn(w.test, calibrate, "mic"));
  switches.forEach(toggle);
  content.append(
    el("h3", "", w.privacy),
    el("p", "", w.warn + " " + w.saved + " " + w.copy),
    btn(w.backup, () => download(false), "download"),
  );
  const file = el("input");
  file.type = "file";
  file.accept = ".json";
  file.hidden = true;
  file.onchange = () => restore(file.files[0]);
  content.append(
    file,
    btn(w.restore, () => file.click()),
    btn(
      w.erase,
      () => {
        if (confirm(w.erase + "?")) {
          listener.templates.clear();
          s = initial();
          days = {};
          undo = [];
          last = 0;
          try {
            localStorage.removeItem("zikirmatik");
            for (const code of Object.keys(languages)) {
              localStorage.removeItem("translations-" + code);
              if (!["tr", "ar", "en"].includes(code)) delete words[code];
            }
          } catch {
            warn();
          }
          persist([], true);
          config();
          close();
          wake();
        }
      },
      "trash-2",
    ),
    btn(w.guide, onboard),
    el("small", "", 'GetDhikr 2.0 · <a href="/lucide.txt">Lucide</a>'),
  );
}
function onboard() {
  show("GetDhikr", "<p>" + w.startHere + "</p><p>" + w.guideText + "</p>");
  const done = () => {
    s.seen = true;
    persist();
    close();
  };
  content.append(
    btn(
      w.language,
      () => {
        done();
        lang();
      },
      "languages",
    ),
    btn(w.skip, done),
    btn(
      w.test,
      () => {
        done();
        calibrate();
      },
      "mic",
      "primary",
    ),
  );
}
dark.onchange = config;
document.addEventListener("visibilitychange", () => {
  if (document.hidden && listener.active) stop(w.paused);
  if (!document.hidden) {
    wake();
    render();
  }
});
window.onpagehide = () => stop();
window.onoffline = () => {
  $("warning").textContent = w.offline;
};
window.ononline = () => {
  $("warning").textContent = "";
};
window.onkeydown = (e) => {
  if (
    !dialog.open &&
    e.target === document.body &&
    ["Space", "Enter"].includes(e.code)
  ) {
    e.preventDefault();
    if (!e.repeat) $("tap").click();
  }
};
if (portable)
  document.addEventListener("click", (e) => {
    const license = e.target.closest('a[href="/lucide.txt"]');
    if (!license) return;
    e.preventDefault();
    show("Lucide");
    const text = el("pre");
    text.style.whiteSpace = "pre-wrap";
    text.textContent = $("license").content.textContent;
    content.append(text);
  });
$("today").onclick = () => stats();
config();
wake();
if (
  (portable && !s.seen) ||
  (!portable && location.hash === "#ai") ||
  location.hash === "#voice" ||
  location.pathname === "/voice.html"
) {
  patternIntro(false, !portable && location.hash === "#ai");
  if (!portable) history.replaceState(null, "", "/" + location.search);
}
let shownDay = date();
setInterval(() => {
  if (date() !== shownDay) {
    shownDay = date();
    render();
  }
}, 30000);
if (!navigator.onLine) window.onoffline();
if (!portable && import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(warn);
