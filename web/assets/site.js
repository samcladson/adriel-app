const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);
const span = (a, b, v) => clamp((v - a) / (b - a));
const narrow = matchMedia("(max-width:820px) and (max-aspect-ratio:1/1)"), calm = matchMedia("(prefers-reduced-motion:reduce)");
const clock = (h) => { h = ((h % 24) + 24) % 24; const m = Math.floor((h % 1) * 60); return `${Math.floor(h) % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
const RISE = 6.2, SET = 18;

// ---------------------------------------------------------------- the day
// Each chapter has one or more places to stand: the hour, how far the tree has grown, and where you look from.
// u is how far through the chapter you are; between two places the light and the camera move together.
const DAY = {
  hero: (m) => [[0, { hour: 5.85, growth: 0, x: 0, y: 0.36, z: 1.5, ty: 0.16, sy: seedAt }], [1, { arc: m ? 1 : 0.3, hour: 6.15, growth: 0.5, x: 0.05, y: 0.4, z: 1.45, ty: 0.16, sy: seedAt }]],
  still: (m) => [
    [0.04, { arc: m ? 1 : 0.3, hour: 6.42, growth: 0.9, x: 0.1, y: 0.42, z: 1.7, ty: 0.2, sx: m ? 0 : 0.2, sy: m ? -0.27 : -0.14, birds: 1 }],
    [0.5, { arc: m ? 1 : 0.3, hour: 6.95, growth: 1.8, x: 0.15, y: 0.5, z: 2, ty: 0.24, sx: m ? 0 : 0.2, sy: m ? -0.25 : -0.12, birds: 1 }],
    [1, { arc: m ? 1 : 0.3, hour: 7.6, growth: 2.6, x: 0.1, y: 0.62, z: 2.5, ty: 0.3, sx: m ? 0 : 0.2, sy: m ? -0.25 : -0.1 }]],
  today: (m) => [
    [0, { hour: 8, growth: 3, x: 0, y: 0.72, z: 2.9, ty: 0.38, sx: m ? -0.3 : 0.055, sy: m ? -0.2 : -0.13 }],
    [1, { hour: 10, growth: 9, x: 0, y: 1, z: 4.5, ty: 0.72, sx: m ? -0.3 : 0.055, sy: m ? -0.2 : -0.1 }]],
  moods: (m) => [
    [0.1, { hour: 10.6, growth: 15, x: 0.4, y: 1.7, z: 9.4, ty: 1.9, sx: m ? 0.12 : 0.27, sy: m ? -0.1 : -0.06, mood: 1 }],
    [0.92, { hour: 11.4, growth: 18, x: -0.3, y: 1.8, z: 9.6, ty: 1.95, sx: m ? 0.12 : 0.27, sy: m ? -0.1 : -0.06, mood: 1 }]],
  growing: (m) => {
    const at = (hour, growth, z, ty, x = 0) => ({ expo: growth > 40 && growth < 80 ? 0.84 : 0.94, hour: m ? 11.6 + Math.max(0, hour - 12.4) * 0.45 : hour, growth, x, y: 1.5, z: m ? z * 1.26 : z, ty, sx: m ? 0 : 0.17, sy: m ? -0.1 : -0.03 });
    return [[0, at(12.4, 22, 8.4, 2)], [0.26, at(13.4, 36, 9.2, 2.5, 0.7)], [0.44, at(14.2, 46, 9.6, 2.7, 0.4)], [0.66, at(15, 62, 10, 2.9, -0.4)], [0.76, at(15.4, 74, 10.6, 3, -0.6)], [1, at(16, 124, 12.4, 3.2, 0)]];
  },
  pray: (m) => [
    [0.05, { hour: 16.7, growth: 90, x: 2.4, y: 1.5, z: 3.4, tx: m ? 4 : 4.6, ty: 1.9, tz: -8, fov: 42, sy: m ? -0.2 : -0.04 }],
    [1, { hour: 17.15, growth: 90, x: 2.2, y: 1.35, z: 1.6, tx: m ? 3.5 : 4.4, ty: 1.6, tz: -8, fov: 42, sy: m ? -0.2 : -0.04 }]],
  talk: (m) => [
    [0.1, { hour: 17.3, growth: 90, x: -2.6, y: 1.3, z: 11.6, tx: 0, ty: 3, sx: m ? 0 : 0.03, sy: -0.08 }],
    [1, { hour: 17.6, growth: 90, x: -1.2, y: 1.35, z: 11, tx: 0, ty: 3, sx: m ? 0 : 0.03, sy: -0.08 }]],
  // down the path, past the tree and the stones, toward the water
  psalm: (m) => [
    [-0.2, { hour: 17.7, growth: 90, x: 3.6, y: 1.2, z: 1.9, tx: 1.8, ty: 1, tz: -12, fov: 44, sx: m ? 0 : 0.12, sy: m ? -0.14 : -0.05, birds: 1, mist: 1.3 }],
    [0.5, { hour: 17.9, growth: 90, x: 2.4, y: 0.92, z: -1.2, tx: 0.4, ty: 0.5, tz: -14, fov: 44, sx: m ? 0 : 0.12, sy: m ? -0.14 : -0.05, birds: 1, mist: 1.3 }],
    [1, { hour: 18.05, growth: 90, x: 1.0, y: 0.7, z: -6.4, tx: -0.5, ty: -0.6, tz: -22, fov: 44, sx: m ? 0 : 0.12, sy: m ? -0.14 : -0.05, birds: 1, mist: 1.2 }]],
  hours: (m) => [
    [0.1, { hour: m ? 16.2 : 17.35, growth: 90, x: 0, y: 1.9, z: m ? 13 : 11.4, ty: 2.6, fov: m ? 46 : 56, sx: m ? 0 : 0.13, sy: -0.27 }],
    [0.95, { hour: m ? 16.8 : 17.7, growth: 90, x: 0, y: 1.9, z: m ? 13 : 11.2, ty: 2.6, fov: m ? 46 : 56, sx: m ? 0 : 0.13, sy: -0.27 }]],
  places: () => [
    [0.06, { hour: 18.75, growth: 90, x: 1, y: 1.6, z: 12, ty: 7.2, sy: -0.3, stars: 0.8 }],
    [1, { hour: 19.4, growth: 90, x: -1.5, y: 1.6, z: 12, ty: 8.4, sy: -0.34, stars: 0.8 }]],
  letter: (m) => [
    [0.1, { hour: 20, growth: 90, x: 3.4, y: 1.1, z: 9.6, ty: 2.9, sx: m ? 0 : 0.03, sy: -0.1 }],
    [1, { hour: 20.6, growth: 90, x: 2.4, y: 1.1, z: 9.6, ty: 3.2, sx: m ? 0 : 0.03, sy: -0.13 }]],
  plans: () => [
    [0, { hour: 21.4, growth: 90, x: 0, y: 2, z: 12, ty: 9, sy: -0.34, stars: 0.6 }],
    [1, { hour: 22.6, growth: 90, x: 0, y: 2, z: 12, ty: 11, sy: -0.4, stars: 0.6 }]],
  promises: () => [
    [0.2, { hour: 23.4, growth: 90, x: 0, y: 2, z: 12, ty: 11, sy: -0.4, stars: 0.6 }],
    [1, { hour: 25.4, growth: 122, x: 1.6, y: 1.8, z: 10, ty: 8, sy: -0.3, stars: 0.8 }]],
  end: (m) => { const at = (hour, z) => ({ hour, expo: 1.18, growth: 124, x: m ? 2.9 : 2.3, y: 0.62, z, tx: m ? 2.75 : 2.3, ty: 0.5, tz: 0, sx: 0, sy: m ? -0.26 : -0.25, birds: 1 });
    return [[0.2, at(28.9, 4.2)], [0.62, at(29.7, 3.7)], [1, at(30.02, 3.5)]]; },
};
const BASE = { hour: 6, growth: 0, wilt: 0, mood: 0, x: 0, y: 1.6, z: 10, tx: 0, ty: 2, tz: 0, fov: 38, sx: 0, sy: 0, birds: 0, mist: 1, stars: 1, expo: 1, arc: 1 };
const KEYS = Object.keys(BASE);
let seedAt = -0.24;

// ---------------------------------------------------------------- measuring
let H = innerHeight, W = innerWidth, chapters = [], stations = [];
function measure() {
  H = innerHeight; W = innerWidth;
  // The seed rests in the space the opening words leave free, whatever the size of the window.
  const words = $(narrow.matches ? ".hero .lead" : ".hero h1"), pin = $(".hero .pin").getBoundingClientRect();
  const free = words.getBoundingClientRect().bottom - pin.top;
  seedAt = 0.5 - (free + (H - free) * 0.56) / H;
  chapters = $$("[data-ch]").map((el) => { const r = el.getBoundingClientRect(), top = r.top + scrollY; return { id: el.dataset.ch, el, top, run: Math.max(1, r.height - H), h: r.height }; });
  stations = chapters.flatMap((c) => DAY[c.id](narrow.matches).map(([u, s]) => ({ y: c.top + u * c.run, s: { ...BASE, ...s } })));
}
const through = (id) => { const c = chapters.find((x) => x.id === id); return c ? (scrollY - c.top) / c.run : -1; };
function here(y) {
  let i = stations.findIndex((s) => s.y > y);
  if (i < 0) return { ...stations[stations.length - 1].s };
  if (i === 0) return { ...stations[0].s };
  const a = stations[i - 1], b = stations[i];
  let t = ease(clamp((y - a.y) / (b.y - a.y)));
  if (calm.matches) t = t < 0.5 ? 0 : 1;
  const o = {}; for (const k of KEYS) o[k] = a.s[k] + (b.s[k] - a.s[k]) * t;
  return o;
}

// ---------------------------------------------------------------- words that light, parts, the tree's days
const lit = $$(".lit").map((p) => ({ words: $$("span", p), ch: p.closest("[data-ch]").dataset.ch }));
const parts = $$(".parts li"), shots = $$(".glassy img"), bubbles = $$(".chat>*"), fruits = $$(".fruits li");
const cache = new Map();
const css = (el, k, v) => { const id = cache.get(el) ?? cache.set(el, {}).get(el); if (id[k] !== v) { id[k] = v; el.style.setProperty(k, v); } };
const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };
const STAGE = (g) => (g < 24 ? "Turning to wood" : g < 34 ? "A young tree" : g < 46 ? "A tree in blossom" : g < 75 ? "A tree bearing fruit" : g < 120 ? "A home for the birds" : "A tree with a seedling beside it");
let part = -1;
function words() {
  const u = through("still"), v = through("psalm");
  for (const l of lit) { const n = l.words.length, k = l.ch === "still" ? span(0.0, 0.4, u) : span(0.02, 0.62, v); l.words.forEach((w, i) => css(w, "--o", (0.24 + 0.76 * clamp(k * (n + 2) - i)).toFixed(2))); }
  css($(".still blockquote"), "opacity", (1 - span(0.52, 0.62, u)).toFixed(2));
  css($(".still .after"), "opacity", span(0.63, 0.74, u).toFixed(2));
  css($(".psalm mark"), "--kept", ease(span(0.64, 0.82, v)).toFixed(3));
  css($(".psalm-foot"), "opacity", span(0.7, 0.86, v).toFixed(2));
  const k = clamp(Math.floor(through("today") * 6.02), 0, 5);
  if (k !== part) { part = k; parts.forEach((p, i) => { p.classList.toggle("on", i === k); p.classList.toggle("gone", i < k); }); shots.forEach((p, i) => p.classList.toggle("on", i === k)); }
  const t = through("talk"); bubbles.forEach((b, i) => b.classList.toggle("on", t > [-0.25, 0.08, 0.3, 0.52][i]));
  css($(".arches"), "--walk", `${(-ease(span(0.04, 0.96, through("places"))) * Math.max(0, $(".arches").scrollWidth - W)).toFixed(1)}px`);
  css($(".arches"), "--drift", `${((0.5 - span(0, 1, through("places"))) * 15).toFixed(2)}%`);
  const l = ease(span(-0.7, 0.35, through("letter"))); css($(".paper"), "--lx", `${((1 - l) * 58).toFixed(1)}deg`); css($(".paper"), "--ly", `${((1 - l) * 30).toFixed(1)}svh`);
}

// ---------------------------------------------------------------- the light behind the words
// The land dims itself wherever there is something to read. `cap` is how bright it may get there: lower for small type.
const BIG = 0.2, SMALL = 0.112;
const READ = {
  hero: [["h1", BIG], [".lead", SMALL], [".soon", SMALL]],
  still: [["blockquote .lit", BIG], ["blockquote cite", SMALL], [".after", SMALL]],
  today: [["h2", BIG], [".today-words>p", SMALL], [".parts li.on", SMALL]],
  moods: [["h2", BIG], [".moods-words>p", SMALL], [".feelings", 0.15], [".answer", SMALL]],
  growing: [["h2", BIG], [".grow-words p", SMALL, ".grow-words p:last-of-type"], [".count .day", BIG], ["#stage-name", SMALL]],
  pray: [["h2", BIG], [".side p", SMALL], [".breath .in", SMALL], [".breath .out", SMALL]],
  talk: [["h2", BIG], [".side p", SMALL]],
  psalm: [[".lit", BIG], ["blockquote cite", SMALL], [".psalm-foot", SMALL]],
  hours: [["h2", BIG], [".hours-words p", SMALL], ["#sun-times", SMALL]],
  places: [["h2", BIG], [".places-words p", SMALL]],
  letter: [["h2", BIG], [".side p", SMALL]],
  plans: [], promises: [],
  end: [["blockquote p", BIG], ["cite", SMALL], [".why", SMALL], [".soon", SMALL], [".foot", SMALL]],
};
// Each view also has one broad sweep of deeper light, coming in from the side its words are on, so no patch ever shows.
const SWEEP = { hero: "top", still: "left", today: "left", moods: "left", growing: "left", pray: "left", talk: "right", psalm: "left", hours: "left", letter: "left", end: "top" };
const GENTLE = { hero: 0.22, still: 0.24, end: 0.155, psalm: 0.2 };
const range = document.createRange();
const inkOf = (el) => { range.selectNodeContents(el); return range.getBoundingClientRect(); };
function shade() {
  const wide = 70 + Math.min(W, H) * 0.13, out = [], add = (r, cap, k, soft) => { if (k > 0.02 && r.width && r.bottom > -80 && r.top < H + 80 && out.length < 16) out.push({ x0: r.left - 6, y0: r.top - 2, x1: r.right + 6, y1: r.bottom + 2, cap, k, soft }); };
  if (!dial.classList.contains("rest")) add($("span", dial).getBoundingClientRect(), SMALL, 1, 60);
  if (!barEl.classList.contains("away")) add(barEl.getBoundingClientRect(), 0.13, 1, 90);
  if (near("growing", -0.1, 1.1)) for (const r of named) add(r, 0.13, 1, narrow.matches ? 46 : 92);
  for (const c of chapters) {
    if (scrollY < c.top - H || scrollY > c.top + c.h) continue;
    const from = SWEEP[c.id] && (narrow.matches ? "top" : SWEEP[c.id]), all = { left: 1e5, right: -1e5, bottom: -1e5 }, slot = out.length; let any = 0;
    if (from) out.push(null);
    for (const [q, cap, to] of READ[c.id]) {
      const el = $(q, c.el); if (!el || !el.offsetParent) continue;
      let r = inkOf(el); if (to) { const z = $(to, c.el); if (z?.offsetParent) { const b = inkOf(z); r = { left: Math.min(r.left, b.left), right: Math.max(r.right, b.right), top: r.top, bottom: Math.max(r.bottom, b.bottom), width: r.width }; } }
      const look = getComputedStyle(el), o = +look.opacity * (el.parentElement === c.el ? 1 : +getComputedStyle(el.parentElement).opacity);
      if (o > 0.02 && r.width && !el.closest(".breath,.hours-foot,.foot")) { any = Math.max(any, o); all.left = Math.min(all.left, r.left); all.right = Math.max(all.right, r.right); if (!narrow.matches || r.top < H * 0.45) all.bottom = Math.max(all.bottom, r.bottom); }
      add(r, cap === SMALL && parseFloat(look.fontSize) >= 24 ? BIG : cap, o, wide); // large type needs less shade
    }
    if (!from) continue;
    // it comes and goes with the view itself
    const seen = clamp(1.25 - Math.max(0, c.top - scrollY, scrollY - c.top - c.run) / H * 1.6) * (any ? 1 : 0);
    out[slot] = { x0: from === "right" ? (all.left + all.right) / 2 : -W, x1: from === "left" ? all.left + (all.right - all.left) * 0.45 : W * 2, y0: -H, y1: from === "top" ? all.bottom - H * 0.12 : H * 2, cap: GENTLE[c.id] ?? 0.15, k: seen, soft: from === "top" ? H * 0.24 : W * 0.2 };
  }
  return out.filter(Boolean).filter((b) => b.k > 0.02).slice(0, 12);
}

// ---------------------------------------------------------------- moods
const MOODS = {
  happy: ["Warm first light. Let’s begin with thanks.", "This is the day that Yahweh has made. We will rejoice and be glad in it!", "Psalm 118:24"],
  peaceful: ["Still and steady. Rest in Him today.", "Peace I leave with you. My peace I give to you; not as the world gives, I give to you. Don’t let your heart be troubled, neither let it be fearful.", "John 14:27"],
  hopeful: ["Something new is growing.", "Now may the God of hope fill you with all joy and peace in believing, that you may abound in hope, in the power of the Holy Spirit.", "Romans 15:13"],
  grateful: ["The harvest light. Count the gifts.", "Every good gift and every perfect gift is from above, coming down from the Father of lights, with whom can be no variation, nor turning shadow.", "James 1:17"],
  seeking: ["The long view. Let’s look for Him together.", "You shall seek me, and find me, when you search for me with all your heart.", "Jeremiah 29:13"],
  anxious: ["Quiet before the day. You are not alone.", "In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God.", "Philippians 4:6"],
  overwhelmed: ["Beside still waters. One thing at a time.", "Come to me, all you who labor and are heavily burdened, and I will give you rest.", "Matthew 11:28"],
  confused: ["Clarity comes slowly. He is patient.", "Trust in Yahweh with all your heart, and don’t lean on your own understanding.", "Proverbs 3:5"],
  grieving: ["The hour of comfort. He is near.", "Yahweh is near to those who have a broken heart, and saves those who have a crushed spirit.", "Psalm 34:18"],
};
const mood = { a: "peaceful", b: "peaceful", t: 1 };
const feelings = $(".feelings"), ids = Object.keys(MOODS);
let turning;
function feel(id, focus) {
  $$("button", feelings).forEach((b) => { const on = b.dataset.id === id; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus({ preventScroll: true }); });
  if (id === mood.b) return;
  if (mood.t > 0.5) mood.a = mood.b;
  mood.b = id; mood.t = 0;
  const box = $(".answer"); box.classList.add("turn"); clearTimeout(turning);
  turning = setTimeout(() => { const [line, verse, ref] = MOODS[id]; text($("#mood-line"), line); text($("#mood-verse"), `“${verse}”`); text($("#mood-ref"), ref); box.classList.remove("turn"); }, calm.matches ? 0 : 320);
}
feelings.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) feel(b.dataset.id); });
feelings.addEventListener("keydown", (e) => { const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault(); feel(ids[(ids.indexOf($("[aria-checked=true]", feelings).dataset.id) + step + 9) % 9], true); });
{ const h = new Date().getHours(); text($("#heart"), `How is your heart ${h < 4 || h >= 21 ? "tonight" : h < 12 ? "this morning" : h < 17 ? "this afternoon" : "this evening"}?`); }

let wilt = 0;
$(".quiet").addEventListener("click", (e) => { wilt = wilt ? 0 : 1; e.currentTarget.setAttribute("aria-pressed", !!wilt); text(e.currentTarget, wilt ? "Come back to it" : "See it after quiet days"); });

// ---------------------------------------------------------------- the sun in your hand
const bar = $("#hour"), sunEl = $(".sun");
let own = null; // the hour someone has chosen, while they're in that chapter
const setOwn = (h) => { own = clamp(h, 4.5, 21.5); bar.value = own; bar.setAttribute("aria-valuetext", clock(own)); text($(".sun span"), clock(own)); };
bar.addEventListener("input", () => setOwn(+bar.value));
let held = false;
const hourUnder = (e) => { // the point on the sun's path nearest the finger
  let best = 0, d = 1e9;
  for (const p of path) { const q = Math.abs(p.x - e.clientX) + 0.35 * Math.abs(p.y - e.clientY); if (q < d) { d = q; best = p.h; } }
  return best;
};
bar.addEventListener("pointerdown", (e) => { if (!path.length) return; e.preventDefault(); bar.focus({ preventScroll: true }); held = true; bar.setPointerCapture(e.pointerId); sunEl.classList.add("held"); setOwn(hourUnder(e)); });
bar.addEventListener("pointermove", (e) => { if (held) setOwn(hourUnder(e)); });
for (const k of ["pointerup", "pointercancel"]) bar.addEventListener(k, () => { held = false; sunEl.classList.remove("held"); });
let path = [];
let place = null;
// The visitor's own sunrise and sunset, guessed from the time zone as the app does. Nothing is sent anywhere.
const app = () => (place ??= import("./sun.js").then((A) => { const now = new Date(), w = A.whereFromZone(now), s = A.sunTimes(now, w.lat, w.lng) ?? { rise: 6.5, set: 18.5 }; return s; }));
$("#my-sky").addEventListener("click", async () => {
  const { rise, set } = await app(), d = new Date(), h = d.getHours() + d.getMinutes() / 60;
  // their day, laid over this one: their sunrise is our sunrise
  const day = h >= rise && h <= set ? RISE + ((h - rise) / (set - rise)) * (SET - RISE) : h > set ? Math.min(21.5, SET + (h - set)) : Math.max(4.5, RISE - (rise - h));
  own = own ?? cur.hour; glide = { from: own, to: clamp(day, 4.5, 21.5), t: 0, label: `Your sky, ${clock(h)}` };
});
let glide = null;

new IntersectionObserver(async (es, o) => {
  if (!es.some((e) => e.isIntersecting)) return;
  o.disconnect(); $$(".arch img").forEach((i) => (i.loading = "eager")); // they arrive from the side, so ask for them early
  const { rise, set } = await app(); text($("#sun-times"), `Where you are, the sun rises around ${clock(rise)} and sets around ${clock(set)} today.`);
}, { rootMargin: "200% 0px" }).observe($(".hours"));

// ---------------------------------------------------------------- the bar and the dial
let last = 0;
const barEl = $(".bar"), dial = $(".dial"), orb = $(".dial .orb"), arc = $(".dial .arc"), len = arc.getTotalLength();
addEventListener("scroll", () => { const y = scrollY; if (Math.abs(y - last) < 6) return; barEl.classList.toggle("away", y > last && y > H * 0.5); barEl.classList.toggle("over", y > H * 0.6); last = y; dirty = true; }, { passive: true });
function tell(h) {
  const day = ((h % 24) + 24) % 24, k = clamp((day - RISE) / (SET - RISE)), night = day < RISE || day > SET;
  const n = day > SET ? (day - SET) / (24 - SET + RISE) : (day + 24 - SET) / (24 - SET + RISE), p = arc.getPointAtLength((night ? n : k) * len);
  orb.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); css(dial, "--gone", (night ? n : k).toFixed(3)); dial.classList.toggle("dark", night); dial.classList.toggle("rest", ["hours", "places", "plans", "promises", ...(narrow.matches ? ["talk", "letter"] : [])].some((id) => near(id, -0.12, 1.12))); text($("span", dial), clock(Math.round(day * 12) / 12));
}

// ---------------------------------------------------------------- one frame
let land = null, cur = null, dirty = true, t0 = 0, prev = 0, px = 0, py = 0, mx = 0, my = 0, woke = 0;
addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5; } }, { passive: true });
const near = (id, a = -0.6, b = 1.5) => { const u = through(id); return u > a && u < b; };

function step(now, dt) {
  const to = here(scrollY); let k = cur ? 1 - Math.exp(-dt * 5.2) : 1;
  if (calm.matches) k = 1;
  if (!cur) cur = { ...to };
  if (!near("hours", -0.25, 1.25)) { if (own != null && !near("hours", -0.5, 1.5)) { own = null; glide = null; text($(".sun span"), "Drag the sun"); } }
  if (glide) { glide.t = Math.min(1, glide.t + dt / 2.6); setOwn(glide.from + (glide.to - glide.from) * ease(glide.t)); text($(".sun span"), glide.label); if (glide.t >= 1 || held) glide = null; }
  if (own != null && near("hours", -0.25, 1.25)) to.hour = own;
  to.wilt = near("growing", -0.1, 1.05) ? wilt : 0;
  for (const q of KEYS) cur[q] += (to[q] - cur[q]) * (q === "hour" && own != null ? Math.min(1, k * 2.2) : q === "wilt" ? k * 0.4 : k);
  mood.t = Math.min(1, mood.t + dt / (calm.matches ? 0.01 : 1.9));
  px += (mx - px) * Math.min(1, dt * 2.4); py += (my - py) * Math.min(1, dt * 2.4);
  const far = Math.hypot(cur.x - cur.tx, cur.z - cur.tz), live = calm.matches ? 0 : 1;
  // the first few seconds: the light comes up, and the seed answers it
  woke = Math.min(1, woke + dt / 3.4); const w = calm.matches ? 1 : ease(woke);
  return { ...cur, hour: cur.hour - (1 - w) * 0.75 * clamp(1 - scrollY / H), seedGlow: 0.15 + 0.85 * ease(clamp(woke * 1.6 - 0.6)), rise: RISE, set: SET,
    x: cur.x + px * far * 0.05 * live, y: cur.y - py * far * 0.022 * live, mood: cur.mood, moodA: mood.a, moodB: mood.b, moodT: ease(mood.t), fruitGlow: 0.1 * span(46, 50, cur.growth) };
}

// The nine fruit are named the way an old botanical plate names its parts: a fine line out to the side of the tree.
const plate = $(".stems"), SVG = "http://www.w3.org/2000/svg";
const lines = fruits.map(() => { const g = document.createElementNS(SVG, "g"); g.innerHTML = '<path pathLength="1"/><circle r="3"/>'; plate.append(g); return g; });
let sides = null, named = [];
function name() {
  const u = through("growing"), ripe = (i) => !!land && cur.growth > 47.5 + i * 1.4 && cur.growth < 78 && u < 1.02 && cur.wilt < 0.4; named = [];
  if (!fruits.some((_, i) => ripe(i))) { fruits.forEach((li, i) => { li.classList.remove("on"); lines[i].classList.remove("on"); }); sides = null; return; }
  const at = fruits.map((_, i) => land.fruitAt(i)), mid = at.reduce((n, p) => n + p.x, 0) / 9, reach = Math.max(...at.map((p) => Math.abs(p.x - mid)));
  if (!sides) { const order = at.map((p, i) => i).sort((a, b) => at[a].x - at[b].x); sides = [order.slice(0, 4), order.slice(4)].map((s) => s.sort((a, b) => at[a].y - at[b].y)); }
  const small = narrow.matches, gap = small ? 30 : clamp(H * 0.058, 30, 52), out = reach + (small ? 24 : clamp(W * 0.052, 40, 96));
  sides.forEach((side, k) => {
    const top = Math.min(...at.map((p) => p.y)), low = Math.max(...at.map((p) => p.y)), step = Math.max(gap, (low - top) / side.length), y0 = (top + low) / 2 - (step * (side.length - 1)) / 2;
    let box = null, above = -99;
    side.forEach((i, n) => {
      const li = fruits[i], w = li.offsetWidth, edge = k ? Math.min(W - w - 14, mid + out) : Math.max(w + 14, mid - out), on = ripe(i), p = at[i];
      // A name never lies on a fruit, its own or another's: it steps down or up to where it's clear.
      const l0 = k ? edge : edge - w, clear = (y) => y - above > 21 && !at.some((q) => q.x > l0 - 9 && q.x < l0 + w + 9 && Math.abs(q.y - y) < 17);
      const want = y0 + n * step, y = want + ([0, 6, -6, 12, -12, 18, -18, 24, -24, 30].find((d) => clear(want + d)) ?? 0); above = y;
      li.classList.toggle("on", on); lines[i].classList.toggle("on", on);
      li.style.transform = `translate(${(k ? edge : edge - w).toFixed(1)}px,${(y - li.offsetHeight / 2).toFixed(1)}px)`;
      const from = edge + (k ? -8 : 8), bend = from + (k ? -1 : 1) * Math.min(26, Math.abs(p.x - from) * 0.4);
      lines[i].firstChild.setAttribute("d", `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${bend.toFixed(1)} ${y.toFixed(1)}L${from.toFixed(1)} ${y.toFixed(1)}`); lines[i].lastChild.setAttribute("cx", p.x.toFixed(1)); lines[i].lastChild.setAttribute("cy", p.y.toFixed(1));
      if (on) { const l = k ? edge : edge - w; box = box ? { left: Math.min(box.left, l), right: Math.max(box.right, l + w), top: Math.min(box.top, y - 13), bottom: Math.max(box.bottom, y + 13) } : { left: l, right: l + w, top: y - 13, bottom: y + 13 }; }
    });
    if (box) named.push({ ...box, width: 1 });
  });
}

function dress(s) { // everything on the page that hangs on the land
  tell(s.hour);
  if (near("growing", -0.3, 1.3)) {
    text($("#day"), String(Math.round(cur.growth))); text($("#stage-name"), cur.wilt > 0.5 ? "Tired, and still alive" : STAGE(cur.growth));
    name();
  }
  if (near("pray")) { const p = land?.sunAt(s.hour) ?? { x: W * 0.7, y: H * 0.45 }; $(".breath").style.transform = `translate(${clamp(p.x, W * 0.2, W * 0.86).toFixed(1)}px,${p.y.toFixed(1)}px)`; }
  if (near("hours") && land) {
    path = []; for (let h = 4.5; h <= 21.51; h += 0.25) path.push({ h, ...land.sunAt(h) });
    $(".path path").setAttribute("d", "M" + path.filter((p) => p.h >= RISE - 0.3 && p.h <= SET + 0.3).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L"));
    const p = land.sunAt(clamp(s.hour, 4.5, 21.5)); sunEl.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; sunEl.classList.toggle("up", p.y > H * 0.5); css(sunEl, "--nudge", `${(clamp(p.x, 78, W - 78) - p.x).toFixed(0)}px`); if (own == null) bar.value = cur.hour;
  }
  if (near("today")) { const u = through("today"); css($(".phone"), "--ry", `${(-13 + px * 16 + Math.sin(u * 6) * 4).toFixed(2)}deg`); css($(".phone"), "--rx", `${(2 - py * 10).toFixed(2)}deg`); css($(".glassy"), "--sheen", `${(px * 30).toFixed(1)}%`); }
}

// Watch how long frames take, and trade a little sharpness for smoothness when a device needs it.
const times = [];
let slow = 0, quick = 0, frames = 0, raised = 0;
function pace(dt) {
  if (times.push(dt * 1000) > 600) times.shift();
  if (frames++ < 20 || dt > 0.2) return;
  if (dt > 0.0235) { slow++; quick = Math.max(0, quick - 2); } else { quick++; slow = Math.max(0, slow - 0.6); }
  if (slow > 14) { slow = 0; quick = 0; raised++; if (!land.ease(0.86)) land.thin(0.6); }
  if (quick > 420 && raised < 1) { quick = 0; land.ease(1.12); }
}

let paused = false;
function frame(now) {
  if (paused) return requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - prev) / 1000 || 0.016), real = (now - prev) / 1000; prev = now;
  if (!calm.matches || dirty) { const s = step(now, dt); words(); s.words = shade(); land.render(s, calm.matches ? 8 : (now - t0) / 1000 + 8); dress(s); dirty = calm.matches && woke < 1; }
  pace(real);
  requestAnimationFrame(frame);
}
function flat() { // no 3D here: a still picture for each part of the day
  root.classList.add("flat", "live");
  const go = () => { const s = here(scrollY); cur = s; words(); dress(s); const h = s.hour % 24; $(".world").dataset.at = h < 7.4 && h > 4.5 ? "dawn" : h >= 7.4 && h < 16.4 ? "day" : h >= 16.4 && h < 18.6 ? "gold" : "night"; };
  addEventListener("scroll", go, { passive: true }); addEventListener("resize", go); go();
}

let sized;
const resized = () => { clearTimeout(sized); sized = setTimeout(() => { measure(); land?.size(); dirty = true; }, 60); };
addEventListener("resize", resized);
calm.addEventListener("change", () => (dirty = true));
new ResizeObserver(() => { measure(); dirty = true; }).observe($("main"));
await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
measure(); words();
try {
  if (new URLSearchParams(location.search).has("flat")) throw 0;
  const { createLand } = await import("./land.js"); // on its own, so the page still works if it never arrives
  land = createLand($("#land"), { still: calm.matches });
  await land.compile();
  land.size(); measure();
  t0 = prev = performance.now(); requestAnimationFrame((n) => { prev = n; frame(n); requestAnimationFrame(() => root.classList.add("live")); });
  $("#land").addEventListener("webglcontextlost", (e) => { e.preventDefault(); location.reload(); });
} catch (e) { if (e) console.warn("Showing still pictures instead of the living landscape.", e); land = null; $("#land").remove(); flat(); }
// for checking the page: ?look lets a test jump straight to a place in the day
if (location.search.includes("look")) window.adriel = { get land() { return land; }, chapters: () => chapters, snap() { cur = null; woke = 1; own = null; }, get cur() { return cur; }, pause(v) { paused = v; }, times };
