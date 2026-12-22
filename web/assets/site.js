import * as A from "./world.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const url = (svg) => "data:image/svg+xml," + encodeURIComponent(svg);

// ---- the visitor's own sun, guessed from the time zone as the app does. Nothing is sent anywhere.
const today = new Date();
const where = A.whereFromZone(today);
const { rise, set } = A.sunTimes(today, where.lat, where.lng) ?? { rise: 6.5, set: 18.5 };
const nowHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const clock = (h) => new Date(2026, 0, 1, Math.floor(h) % 24, Math.floor((h % 1) * 60)).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase();
const PHASE = { dawn: "Dawn", morning: "Morning", noon: "Noon", afternoon: "Afternoon", golden: "Golden hour", dusk: "Dusk", night: "Night" };
const world = (o) => A.composeWorld({ rise, set, ...o });

let hour = nowHour();
let own = false; // the visitor moved the sun
const quarter = (h) => Math.round(h * 4) / 4;

// ---- pictures: a new one fades in over the last, so the land never thins out between them
async function show(el, src) {
  if (el.dataset.src === src) return;
  el.dataset.src = src;
  const img = new Image();
  img.alt = "";
  img.src = src;
  await img.decode().catch(() => {});
  if (el.dataset.src !== src) return;
  const old = [...el.children];
  if (old.length) img.className = "fade";
  el.append(img);
  setTimeout(() => old.forEach((o) => o.remove()), old.length ? 750 : 0);
}

// Scenes are painted only once they're near the screen, and again only when their light changes.
const near = new Set();
const paint = (el) => show(el, url(A.scene(world({ hour: el.dataset.hour ? +el.dataset.hour : quarter(hour), mood: el.dataset.mood ?? "peaceful", place: el.dataset.place, season: el.dataset.season }))));
const seen = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return near.delete(e.target);
  near.add(e.target);
  paint(e.target);
}), { rootMargin: "500px" });
const watch = (el) => seen.observe(el);

// ---- the light of the page
const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** A veil over the sky, only as strong as the words on it need: nearly nothing at noon, most around sunset. */
function veil(w) {
  const [a, b, c] = w.sky;
  const color = w.night ? A.mix(a, "#141E2E", 0.6) : A.mix(c, "#FFFDF6", 0.55);
  const under = [A.mix(a, b, 0.05), A.mix(a, b, 0.5), b, A.mix(b, c, 0.4)];
  let t = 0.06;
  while (t < 0.9 && !under.every((u) => { const l = lum(A.mix(u, color, t)); return w.night ? l <= 0.13 : l >= 0.3; })) t += 0.02;
  return `color-mix(in srgb, ${color} ${Math.round(t * 100)}%, transparent)`;
}
const css = (o) => { for (const k in o) root.style.setProperty(k, o[k]); };
function light() {
  const w = world({ mood: "peaceful", hour });
  const night = w.night;
  const frost = A.frostOf(w).shown;
  const page = night ? A.mix(frost[0][0], frost[1][0], 0.45) : A.mix(frost[3][3], "#FFFDF6", 0.5);
  const up = (hour - rise) / (set - rise); // 0 at sunrise, 1 at sunset
  const dark = ((hour - set + 24) % 24) / (24 - set + rise);
  css({
    "--sky0": w.sky[0], "--sky1": w.sky[1], "--sky2": w.sky[2], "--sun": w.vals.sun, "--page": page,
    "--veil": veil(w), "--glow": w.vals.glowOp, "--star": w.vals.starOp, "--moon": w.vals.moonOp,
    "--sun-x": `${14 + 72 * Math.min(1.08, Math.max(-0.08, up))}%`,
    "--sun-y": `${52 - 40 * Math.sin(Math.PI * Math.min(1.12, Math.max(-0.12, up)))}%`,
    // low on the right, clear of the words
    "--moon-x": `${80 + 8 * Math.min(1, dark)}%`, "--moon-y": `${43 - 3 * Math.sin(Math.PI * Math.min(1, dark))}%`,
  });
  const side = night ? "night" : "day";
  if (root.dataset.light !== side || !light.done) {
    root.dataset.light = side;
    $$("[data-shot]").forEach((i) => { const src = `assets/screens/${i.dataset.shot}-${side}.webp`; if (i.getAttribute("src") !== src) i.src = src; });
  }
  light.done = true;
  $("meta[name=theme-color]").content = w.sky[0];
  const phase = PHASE[w.phase];
  const bar = $("#hour");
  bar.value = quarter(hour);
  bar.setAttribute("aria-valuetext", `${clock(hour)}, ${phase}`);
  $("#clock").textContent = own ? `${clock(hour)} · ${phase}` : `Your sky now · ${clock(hour)}`;
  $("#back-to-now").hidden = !own;
  $("#light-name").textContent = `${phase}, ${clock(hour)}.`;
  $$(".hours button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.phase === w.phase));
  const part = hour < 4 || hour >= 21 ? "tonight" : hour < 12 ? "this morning" : hour < 17 ? "this afternoon" : "this evening";
  $("#heart").textContent = `How is your heart ${part}?`;
  land();
}

// The wide meadow, redrawn as fast as the browser can keep up and no faster.
let drawing = false, waiting = false;
async function land() {
  if (drawing) return void (waiting = true);
  drawing = true;
  const w = world({ mood: "peaceful", hour: quarter(hour) });
  await Promise.all($$(".land").map((el) => {
    const { width, height } = el.getBoundingClientRect();
    return show(el, url(A.meadow(w, (height / width) * 390)));
  }));
  drawing = false;
  if (waiting) { waiting = false; land(); }
}

let settle;
function setHour(h, byHand) {
  hour = h;
  own = byHand;
  light();
  clearTimeout(settle);
  settle = setTimeout(() => near.forEach(paint), 260);
}

// ---- stars, the same sky every night
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
css({ "--stars": `url("${url(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="520">${Array.from({ length: 95 }, () => `<circle cx="${(rand() * 900).toFixed(0)}" cy="${(rand() * 520).toFixed(0)}" r="${(0.5 + rand() * 1.1).toFixed(2)}" fill="#fff" opacity="${(0.25 + rand() * 0.6).toFixed(2)}"/>`).join("")}</svg>`)}")` });

// ---- the plant
function plant(el, growth, wilt = 0) {
  const p = A.plant(growth, wilt);
  if (!el.children.length) el.innerHTML = '<img alt=""><img class="breeze" alt="">';
  el.children[0].src = url(p.ground);
  el.children[1].src = url(p.moving);
}
$$(".plant[data-growth]").forEach((el) => plant(el, +el.dataset.growth));

// The slider gives the early days, when most changes, more room than the later ones.
const STOPS = [[0, 0], [8, 1], [16, 3], [26, 7], [36, 14], [48, 24], [60, 34], [72, 48], [82, 75], [90, 90], [100, 125]];
const daysAt = (x) => { const i = Math.max(1, STOPS.findIndex((s) => s[0] >= x)); const [a, b] = [STOPS[i - 1], STOPS[i]]; return Math.round(a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1])); };
let wilt = 0;
function grow() {
  const x = +$("#days").value;
  const d = daysAt(x);
  plant($("#grow-plant"), d || 0.2, wilt);
  $("#grow-day").textContent = d ? `Day ${d}` : "Before day 1";
  $("#grow-name").textContent = wilt ? "Tired, and still alive" : A.growthName(d || 0.2);
  $("#days").setAttribute("aria-valuetext", `${d ? `Day ${d}` : "Before the first day"}, ${$("#grow-name").textContent}`);
  $("#days").style.setProperty("--groove", `linear-gradient(90deg,var(--accent) ${x}%,var(--track) ${x}%)`);
}
$("#days").addEventListener("input", grow);
$$("[data-wilt]").forEach((b) => b.addEventListener("click", () => {
  wilt = +b.dataset.wilt;
  $$("[data-wilt]").forEach((o) => o.setAttribute("aria-pressed", o === b));
  grow();
}));

// ---- moods
const MOODS = [["happy", "Great", "Golden Morning"], ["peaceful", "Peaceful", "Sage Meadow"], ["hopeful", "Hopeful", "Spring Sky"], ["grateful", "Grateful", "Autumn Field"], ["seeking", "Seeking", "Clear Horizon"], ["anxious", "Anxious", "Misty Dawn"], ["overwhelmed", "Stressed", "Still Waters"], ["confused", "Unsure", "Soft Haze"], ["grieving", "Grieving", "Dusk Lavender"]];
const chips = $(".chips");
const moodScene = $(".mood-window .scene");
function pick(id, focus) {
  const [, , name] = MOODS.find((m) => m[0] === id);
  const v = A.FALLBACK_DAYS[id].verse;
  $$("button", chips).forEach((b) => { const on = b.dataset.id === id; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
  $("#mood-world").textContent = name;
  $("#mood-line").textContent = A.MOOD_LINE[id];
  $("#mood-verse").textContent = `“${v.text}”`;
  $("#mood-ref").textContent = `${v.book === "Psalms" ? "Psalm" : v.book} ${v.chapter}:${v.verse}`;
  moodScene.dataset.mood = id;
  if (near.has(moodScene)) paint(moodScene);
}
chips.innerHTML = MOODS.map(([id, label]) => `<button type="button" role="radio" data-id="${id}">${label}</button>`).join("");
chips.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(b.dataset.id); });
chips.addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  pick(MOODS[(MOODS.findIndex((m) => m[0] === moodScene.dataset.mood) + step + 9) % 9][0], true);
});
pick("peaceful");

// ---- seven lights of one meadow
const T = A.phaseTimes(rise, set);
$(".hours").innerHTML = Object.keys(PHASE).map((p) => `<button type="button" data-phase="${p}" data-at="${T[p]}" aria-label="${PHASE[p]}, ${clock(T[p])}"><div class="scene" data-hour="${T[p].toFixed(2)}"></div><span>${PHASE[p]}<small>${clock(T[p])}</small></span></button>`).join("");
$(".hours").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setHour(+b.dataset.at, true); });
$("#sun-times").textContent = `Where you are, the sun rises around ${clock(rise)} and sets around ${clock(set)} today.`;

// ---- places and seasons
const card = (kind, id, days, name) => {
  const s = A.SCENERY_INFO[id];
  const art = kind === "place" ? `data-place="${id}"` : `data-place="olive" data-season="${id}"`;
  return `<article class="${kind}"><div class="window"><div class="scene" ${art}></div></div><h3>${name}</h3>` +
    (kind === "place" ? `<p class="days">${days} days</p><p>${s.verse} <b>${s.ref}</b></p>` : `<p class="days">${days} days</p>`) + `</article>`;
};
$(".place-row").innerHTML = A.PLACE_DAYS.map((p) => card("place", p.id, p.days, A.PLACE_NAMES[p.id])).join("");
$(".season-row").innerHTML = A.SEASON_DAYS.map((s) => card("season", s.id, s.days, A.SEASON_NAMES[s.id])).join("");

// ---- off we go
$("#hour").addEventListener("input", (e) => setHour(+e.target.value, true));
$("#back-to-now").addEventListener("click", () => { setHour(nowHour(), false); $("#hour").focus(); });
grow();
light();
$$(".scene").forEach(watch);
let sized;
addEventListener("resize", () => { clearTimeout(sized); sized = setTimeout(land, 200); });
setInterval(() => { if (!own && Math.abs(quarter(nowHour()) - quarter(hour)) > 0) setHour(nowHour(), false); }, 60000);
