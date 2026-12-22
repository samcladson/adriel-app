// Takes the six screens in the phone (web/assets/screens) from the app itself, with made-up words in it (sample.mjs).
//   In the app's folder: npx expo start --web --port 8090.   Then here: node tools/build-screens.mjs [http://localhost:8090]
import path from "node:path";
import fs from "node:fs";
import { chrome, need } from "./app.mjs";
import { BEFORE, KEPT } from "./sample.mjs";

const root = path.resolve(import.meta.dirname, "..");
const sharp = need("sharp"), puppeteer = need("puppeteer-core");
const app = process.argv[2] ?? "http://localhost:8090", dir = path.resolve(process.env.OUT ?? path.join(root, "web/assets/screens"));
fs.mkdirSync(dir, { recursive: true });

/** The screens in the order of the day, each a little later in the morning than the one before. */
const SCREENS = [["checkin", "Today", 7.6, BEFORE], ["verse", "Verse", 7.8], ["word", "Word", 8], ["prayer", "DailyPrayer", 8.2], ["step", "Step", 8.4], ["adriel", "Adriel", 8.6]];
const W = 390, H = 844, wide = 640;
const keep = (all) => Object.fromEntries(Object.entries(all).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
let size = 0;
const take = async ([name, route, hour, but]) => {
  const context = await browser.createBrowserContext(), page = await context.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });
  // Nothing is asked of the server: only what's in sample.mjs is shown.
  await page.setRequestInterception(true);
  page.on("request", (r) => (/supabase|revenuecat/.test(r.url()) ? r.abort() : r.continue()));
  await page.evaluateOnNewDocument((all) => { if (window === top && !localStorage.length) for (const k in all) localStorage.setItem(k, all[k]); }, keep({ ...KEPT, ...but }));
  await page.goto(`${app}/?gallery=app&w=${W}&h=${H}&hour=${hour}&route=${route}`, { waitUntil: "load", timeout: 90000 });
  await page.waitForFunction(() => [...document.querySelectorAll("iframe")].some((f) => f.contentDocument?.querySelector("canvas")?.style.opacity === "1"), { timeout: 60000 });
  await new Promise((r) => setTimeout(r, 6000));
  const file = path.join(dir, `part-${name}.webp`);
  await sharp(Buffer.from(await page.screenshot())).resize(wide, 1385, { fit: "cover" }).webp({ quality: 84, effort: 6 }).toFile(file);
  size += fs.statSync(file).size;
  await context.close();
};
// Two at a time: each draws a landscape of its own.
const left = [...SCREENS];
await Promise.all([0, 1].map(async () => { for (let s; (s = left.shift()); ) await take(s); }));
await browser.close();
console.log(SCREENS.length, "screens,", Math.round(size / 1024), "KB");
