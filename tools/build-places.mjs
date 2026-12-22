// Paints the five places and five seasons from the app's own art, and writes their windows into web/index.html.
//   TOOLS=<folder holding node_modules/puppeteer-core and node_modules/sharp> node tools/build-places.mjs   (after build-world.mjs)
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "..");
const need = createRequire(path.join(path.resolve(process.env.TOOLS ?? root), "x.js"));
const A = await import(pathToFileURL(path.join(root, "tools/out/world.js")));
const sharp = need("sharp"), puppeteer = need("puppeteer-core");
const chrome = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const dir = path.join(root, "web/assets/places");
fs.mkdirSync(dir, { recursive: true });

const places = A.PLACE_DAYS.map((p) => ({ ...p, name: A.PLACE_NAMES[p.id], say: A.SCENERY_INFO[p.id], world: { place: p.id, hour: 9 } }));
const seasons = A.SEASON_DAYS.map((s) => ({ ...s, name: A.SEASON_NAMES[s.id], world: { place: "olive", season: s.id, hour: 10 } }));
const all = [...places, ...seasons];

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.7 });
let size = 0;
for (const w of all) {
  const svg = A.scene(A.composeWorld({ rise: 6.2, set: 18, mood: "peaceful", ...w.world }));
  await page.setContent(`<style>*{margin:0}svg{display:block;width:390px;height:844px}</style>${svg}`);
  const shot = await page.screenshot({ clip: { x: 0, y: 192, width: 390, height: 534 } });
  const file = path.join(dir, `${w.id}.webp`);
  await sharp(Buffer.from(shot)).webp({ quality: 80, effort: 6 }).toFile(file);
  size += fs.statSync(file).size;
}
await browser.close();

const card = (w) =>
  `<article class="arch${w.say ? "" : " wide"}"><figure><img src="assets/places/${w.id}.webp" width="663" height="908" loading="lazy" decoding="async" alt=""></figure>` +
  `<h3>${w.name}</h3><p>${w.days} days with God</p>${w.say ? `<p>${w.say.verse} <b>${w.say.ref}</b></p>` : ""}</article>`;
const file = path.join(root, "web/index.html");
const html = fs.readFileSync(file, "utf8");
const from = html.indexOf('<div class="arches">'), to = html.indexOf("</div></div>", from);
if (from < 0 || to < 0) throw new Error("web/index.html has no row of windows");
fs.writeFileSync(file, `${html.slice(0, from)}<div class="arches">\n      ${all.map(card).join("\n      ")}\n    ${html.slice(to)}`);
console.log(all.length, "windows,", Math.round(size / 1024), "KB");
