// Takes a picture of each of the five places and five seasons in the app's own landscape, and writes their windows into web/index.html.
//   node tools/build-places.mjs [path to the app]
import path from "node:path";
import fs from "node:fs";
import { appPath, bundle, chrome, need } from "./app.mjs";

const root = path.resolve(import.meta.dirname, "..");
const sharp = need("sharp"), puppeteer = need("puppeteer-core");
const code = await bundle(appPath(process.argv[2]), `export { LAND_PAGE } from "./world/live/page"; export { PLACE_NAMES, SEASON_NAMES, SCENERY_INFO } from "./world/places"; export { PLACE_DAYS, SEASON_DAYS } from "./data/growth";`);
const A = await import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));
const dir = path.resolve(process.env.OUT ?? path.join(root, "web/assets/places"));
fs.mkdirSync(dir, { recursive: true });

/** Each in the light that suits it, from where it's best seen. */
const SEEN = {
  olive: { hour: 7.6 }, galilee: { hour: 17.1 }, cedar: { hour: 8.5 }, pasture: { hour: 9.6 }, vineyard: { hour: 16.2 },
  spring: { hour: 7.4, mood: "hopeful" }, rain: { hour: 11 }, summer: { hour: 12.5, mood: "happy" }, autumn: { hour: 10.2 }, winter: { hour: 9.6 },
};
const W = 390, H = 534, density = 1.7;
const shot = (id, of) => { const { hour, mood = "peaceful", ...view } = SEEN[id]; return { id, w: W, h: H, density, quality: 0.95, most: 0.8, mood, hour, ...of, view: { kind: "place", bare: true, horizon: 0.44, ...view } }; };
const places = A.PLACE_DAYS.map((p) => ({ ...p, name: A.PLACE_NAMES[p.id], say: A.SCENERY_INFO[p.id], shot: shot(p.id, { place: p.id }) }));
const seasons = A.SEASON_DAYS.map((s) => ({ ...s, name: A.SEASON_NAMES[s.id], shot: shot(s.id, { season: s.id }) }));
const all = [...places, ...seasons];

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
const pictures = new Map();
let done, failed;
const taken = new Promise((yes, no) => { done = yes; failed = no; });
await page.exposeFunction("said", (m) => {
  const s = JSON.parse(m);
  if (s.t === "none") failed(new Error(s.why));
  if (s.t !== "shot") return;
  if (!s.uri) return failed(new Error(`${s.id}: ${s.why}`));
  pictures.set(s.id, Buffer.from(s.uri.split(",")[1], "base64"));
  if (pictures.size === all.length) done();
});
await page.evaluateOnNewDocument(() => { window.ReactNativeWebView = { postMessage: (m) => window.said(m) }; });
await page.setRequestInterception(true);
page.on("request", (r) => (r.url().startsWith("http://land.localhost") ? r.respond({ contentType: "text/html", body: A.LAND_PAGE }) : r.continue()));
await page.goto("http://land.localhost/");
await page.evaluate((shots) => window.LAND({ hour: 9, rise: 6.2, set: 18, mood: "peaceful", place: null, season: null, growth: 0, wilt: 0, calm: true, view: { kind: "place", bare: true, id: 1, words: [], tops: [], scroll: 0 }, shots }), all.map((w) => w.shot));
const late = setTimeout(() => failed(new Error("The land took too long")), 90000);
await taken;
clearTimeout(late);
await browser.close();
let size = 0;
for (const [id, picture] of pictures) {
  const file = path.join(dir, `${id}.webp`);
  await sharp(picture).resize(663, 908, { fit: "cover" }).webp({ quality: 74, effort: 6 }).toFile(file);
  size += fs.statSync(file).size;
}
console.log(all.length, "windows,", Math.round(size / 1024), "KB");

if (!process.env.OUT) {
  const card = (w) =>
    `<article class="arch${w.say ? "" : " wide"}"><figure><img src="assets/places/${w.id}.webp" width="663" height="908" loading="lazy" decoding="async" alt=""></figure>` +
    `<h3>${w.name}</h3><p>${w.days} days with God</p>${w.say ? `<p>${w.say.verse} <b>${w.say.ref}</b></p>` : ""}</article>`;
  const file = path.join(root, "web/index.html"), html = fs.readFileSync(file, "utf8");
  const from = html.indexOf('<div class="arches">'), to = html.indexOf("</div></div>", from);
  if (from < 0 || to < 0) throw new Error("web/index.html has no row of windows");
  fs.writeFileSync(file, `${html.slice(0, from)}<div class="arches">\n      ${all.map(card).join("\n      ")}\n    ${html.slice(to)}`);
}
